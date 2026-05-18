import { getLeadById, updateLead } from '../db/leads';
import { getDb } from '../db/schema';
import { generatePreCallSummary } from '../ai/summarizer';
import {
  getAvailableSlots,
  bookAppointment,
  sendSMS,
  moveToPipelineStage,
  addNote,
  addContactTag,
} from '../ghl/client';
import { sendSlackMessage } from '../notifications/slack';
import { hotLeadNotification } from '../notifications/templates';
import { config } from '../config';
import { logger } from '../utils/logger';
import type { Slot } from '../ghl/types';

function formatSlotForSMS(slot: Slot, index: number): string {
  const date = new Date(slot.startTime);
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Phoenix',
  };
  return `${index + 1}. ${date.toLocaleString('en-US', options)}`;
}

function addHour(isoString: string): string {
  const d = new Date(isoString);
  d.setHours(d.getHours() + 1);
  return d.toISOString();
}

export async function runBookingWorkflow(leadId: number): Promise<void> {
  const lead = getLeadById(leadId);
  if (!lead) throw new Error(`Lead ${leadId} not found`);

  logger.info('Booking workflow started', { leadId });

  // Move to HOT stage immediately
  await moveToPipelineStage(lead.ghl_contact_id, 'hot');
  updateLead(leadId, { status: 'hot' });

  // Fetch next 3 days of slots
  const today = new Date();
  const threeDaysOut = new Date(today);
  threeDaysOut.setDate(today.getDate() + 3);

  let slots: Slot[] = [];
  try {
    slots = await getAvailableSlots(
      config.ghl.calendarId,
      today.toISOString().split('T')[0]!,
      threeDaysOut.toISOString().split('T')[0]!
    );
  } catch (err) {
    logger.error('Could not fetch calendar slots', { error: String(err) });
  }

  const topSlots = slots.slice(0, 3);

  if (topSlots.length === 0) {
    // No slots available — fall back to asking them to call directly
    await sendSMS(
      lead.ghl_contact_id,
      `Great news, ${lead.name.split(' ')[0]}! You qualify for a free inspection. ` +
        `Our calendar is a bit full right now — call us directly at ${config.business.phone} ` +
        `to lock in a time. We'll make it work!`
    );
    return;
  }

  // Store slot options in the DB so we can match the reply
  const db = getDb();
  db.prepare(
    `INSERT OR REPLACE INTO bookings (lead_id, appointment_time, calendar_id)
     VALUES (?, ?, ?)`
  ).run(leadId, JSON.stringify(topSlots.map((s) => s.startTime)), config.ghl.calendarId);

  const slotList = topSlots.map(formatSlotForSMS).join('\n');
  const firstName = lead.name.split(' ')[0];

  await sendSMS(
    lead.ghl_contact_id,
    `Awesome, ${firstName}! You qualify for a FREE inspection. I have these times available:\n\n` +
      `${slotList}\n\nReply 1, 2, or 3 to confirm — or let me know what works best for you!`
  );

  logger.info('Booking options sent to lead', { leadId, slotsOffered: topSlots.length });
}

export async function confirmBooking(leadId: number, slotIndex: number): Promise<void> {
  const lead = getLeadById(leadId);
  if (!lead) throw new Error(`Lead ${leadId} not found`);

  // Retrieve stored slot options
  const booking = getDb()
    .prepare('SELECT * FROM bookings WHERE lead_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(leadId) as { id: number; appointment_time: string; calendar_id: string } | undefined;

  if (!booking) {
    logger.error('No pending booking found for lead', { leadId });
    return;
  }

  const slotOptions = JSON.parse(booking.appointment_time) as string[];
  const selectedStart = slotOptions[slotIndex];
  if (!selectedStart) {
    await sendSMS(lead.ghl_contact_id, "Hmm, I didn't catch which time you wanted. Reply 1, 2, or 3!");
    return;
  }

  const appointment = await bookAppointment({
    calendarId: booking.calendar_id,
    contactId: lead.ghl_contact_id,
    startTime: selectedStart,
    endTime: addHour(selectedStart),
    title: `Free ${lead.niche} Inspection — ${lead.name}`,
    locationId: config.ghl.locationId,
  });

  // Update DB and GHL
  getDb()
    .prepare('UPDATE bookings SET ghl_appointment_id = ?, confirmed = 1 WHERE id = ?')
    .run(appointment.id, booking.id);

  await moveToPipelineStage(lead.ghl_contact_id, 'booked');
  await addContactTag(lead.ghl_contact_id, 'booked-inspection');
  updateLead(leadId, { status: 'booked' });

  const formattedTime = new Date(selectedStart).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Phoenix',
  });

  // Confirmation SMS to lead
  await sendSMS(
    lead.ghl_contact_id,
    `You're all set, ${lead.name.split(' ')[0]}! 🎉 Your free inspection is confirmed for ` +
      `${formattedTime}. ${config.business.ownerName} will call you beforehand. ` +
      `See you then! — ${config.business.name}`
  );

  // Generate pre-call summary for the owner
  const freshLead = getLeadById(leadId)!;
  const summary = await generatePreCallSummary(freshLead);

  // Add summary as a GHL note for easy access in the CRM
  await addNote(lead.ghl_contact_id, summary.fullSummaryText);

  // Notify owner on Slack with full brief
  const blocks = hotLeadNotification(summary, formattedTime);
  await sendSlackMessage(`🔥 *${lead.name}* just booked a ${lead.niche} inspection!`, blocks);

  logger.info('Booking confirmed', { leadId, appointmentTime: selectedStart });
}
