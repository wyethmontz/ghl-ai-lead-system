import { getLeadById, updateLead } from '../db/leads';
import { getMessageCount } from '../db/conversations';
import { scoreLead } from '../ai/scorer';
import { addContactTag } from '../ghl/client';
import { runBookingWorkflow } from './booking';
import { runNurtureWorkflow } from './nurture';
import { runDisqualifyWorkflow } from './disqualify';
import { logger } from '../utils/logger';

export async function runRoutingWorkflow(leadId: number): Promise<void> {
  const lead = getLeadById(leadId);
  if (!lead) throw new Error(`Lead ${leadId} not found`);

  const messageCount = getMessageCount(leadId);
  const scoreResult = scoreLead({
    is_homeowner: lead.is_homeowner === 1,
    insurance_claim: lead.insurance_claim === 1,
    issue_summary: lead.issue_summary,
    preferred_time: lead.preferred_time,
    messageCount,
    niche: lead.niche,
  });

  // Persist score
  updateLead(leadId, {
    score: scoreResult.score,
    score_label: scoreResult.label,
  });

  // Tag in GHL for easy filtering
  await addContactTag(lead.ghl_contact_id, `score-${scoreResult.label}`);
  await addContactTag(lead.ghl_contact_id, `score-${scoreResult.score}`);

  logger.info('Lead scored and routing', {
    leadId,
    score: scoreResult.score,
    label: scoreResult.label,
    reasons: scoreResult.reasons,
  });

  switch (scoreResult.label) {
    case 'hot':
      await runBookingWorkflow(leadId);
      break;
    case 'warm':
      await runNurtureWorkflow(leadId);
      break;
    case 'cold':
    default:
      await runDisqualifyWorkflow(leadId, scoreResult.reasons.join('; '));
      break;
  }
}
