import { getLeadById, updateLead } from '../db/leads';
import { moveToPipelineStage, addContactTag, addNote, sendSMS } from '../ghl/client';
import { config } from '../config';
import { logger } from '../utils/logger';

const GOODBYE_MESSAGES: Record<string, string> = {
  renter:
    `Thanks for reaching out! Since you're renting, you'd want to loop in your landlord for repairs. ` +
    `Feel free to pass along our info: ${config.business.phone}. Best of luck! — ${config.business.name}`,
  unresponsive:
    `Hey! Just wanted to follow up one last time about your ${config.business.niche} project. ` +
    `We're here whenever you're ready — just reply to this message or call ${config.business.phone}.`,
  default:
    `Thanks for reaching out to ${config.business.name}! Based on what you've shared, ` +
    `we may not be the best fit right now — but we're always here if things change. ` +
    `Have a great day! 😊`,
};

function pickGoodbyeMessage(reason: string): string {
  if (reason.toLowerCase().includes('homeowner') || reason.toLowerCase().includes('renter')) {
    return GOODBYE_MESSAGES['renter']!;
  }
  if (reason.toLowerCase().includes('engagement') || reason.toLowerCase().includes('unanswered')) {
    return GOODBYE_MESSAGES['unresponsive']!;
  }
  return GOODBYE_MESSAGES['default']!;
}

export async function runDisqualifyWorkflow(leadId: number, reason: string): Promise<void> {
  const lead = getLeadById(leadId);
  if (!lead) throw new Error(`Lead ${leadId} not found`);

  logger.info('Disqualify workflow started', { leadId, reason });

  await moveToPipelineStage(lead.ghl_contact_id, 'disqualified');
  await addContactTag(lead.ghl_contact_id, 'not-qualified');
  await addNote(lead.ghl_contact_id, `Disqualified: ${reason}`);
  updateLead(leadId, { status: 'disqualified', disqualify_reason: reason });

  const goodbyeMessage = pickGoodbyeMessage(reason);
  await sendSMS(lead.ghl_contact_id, goodbyeMessage);

  logger.info('Disqualify workflow complete', { leadId });
}
