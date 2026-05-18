import { createLead, updateLead } from '../db/leads';
import { generateFirstMessage } from '../ai/qualifier';
import { getOpeningMessage } from '../ai/prompts';
import { createContact, moveToPipelineStage, sendSMS } from '../ghl/client';
import { config } from '../config';
import { logger } from '../utils/logger';

export interface NewLeadInput {
  ghlContactId?: string;
  firstName: string;
  lastName?: string;
  phone: string;
  email?: string;
  address?: string;
  source?: string;
}

export async function handleNewLead(input: NewLeadInput): Promise<void> {
  const name = [input.firstName, input.lastName].filter(Boolean).join(' ');
  logger.info('New lead intake started', { name, phone: input.phone });

  // Create or sync contact in GHL
  let ghlContactId = input.ghlContactId;
  if (!ghlContactId) {
    const contact = await createContact({
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      email: input.email ?? '',
      address1: input.address,
      source: input.source ?? 'website',
    });
    ghlContactId = contact.id;
  }

  // Persist in our DB
  const lead = createLead({
    ghl_contact_id: ghlContactId,
    name,
    phone: input.phone,
    email: input.email ?? '',
    niche: config.business.niche,
  });

  if (input.address) {
    updateLead(lead.id, { address: input.address });
  }

  // Move to "Contacted" stage in GHL pipeline
  await moveToPipelineStage(ghlContactId, 'contacted');

  // Generate and send the first qualifying message
  const openingMessage = getOpeningMessage(config.business.niche, name);
  await generateFirstMessage(lead.id, config.business.niche, openingMessage);
  await sendSMS(ghlContactId, openingMessage);

  // Move to "Qualifying" stage now that conversation has started
  await moveToPipelineStage(ghlContactId, 'qualifying');
  updateLead(lead.id, { status: 'qualifying' });

  logger.info('Lead intake complete — qualification started', { leadId: lead.id, ghlContactId });
}
