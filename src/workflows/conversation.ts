import { getLeadByGhlId, getLeadByPhone } from '../db/leads';
import { getMessageCount } from '../db/conversations';
import { runQualifier } from '../ai/qualifier';
import { sendSMS } from '../ghl/client';
import { runRoutingWorkflow } from './routing';
import { logger } from '../utils/logger';

export interface InboundSMSInput {
  contactId?: string;
  phone?: string;
  message: string;
}

export async function handleInboundSMS(input: InboundSMSInput): Promise<void> {
  const { contactId, phone, message } = input;

  // Resolve the lead by GHL contact ID or by phone number
  const lead = contactId
    ? getLeadByGhlId(contactId)
    : phone
    ? getLeadByPhone(phone)
    : undefined;

  if (!lead) {
    logger.warn('Inbound SMS: no matching lead found', { contactId, phone });
    return;
  }

  // Don't keep qualifying after a routing decision has been made
  if (['hot', 'warm', 'cold', 'booked', 'disqualified'].includes(lead.status)) {
    logger.info('Inbound SMS received for already-routed lead, handling booking confirmation', {
      leadId: lead.id,
      status: lead.status,
    });
    // Could extend here to handle booking confirmations or re-engagement
    return;
  }

  logger.info('Inbound SMS received', { leadId: lead.id, messageLength: message.length });

  const { responseText, qualificationComplete } = await runQualifier(
    lead.id,
    lead.niche,
    message
  );

  // Send Claude's reply back to the lead
  await sendSMS(lead.ghl_contact_id, responseText);

  // If Claude has collected all 5 data points, start the routing workflow
  if (qualificationComplete) {
    logger.info('Qualification complete — triggering routing', { leadId: lead.id });
    await runRoutingWorkflow(lead.id);
    return;
  }

  // Safety net: force routing after too many messages to avoid infinite loops
  const messageCount = getMessageCount(lead.id);
  if (messageCount >= 12) {
    logger.warn('Max message count reached — forcing routing', { leadId: lead.id });
    await runRoutingWorkflow(lead.id);
  }
}
