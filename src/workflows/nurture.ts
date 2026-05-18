import { getLeadById, updateLead } from '../db/leads';
import { moveToPipelineStage, addContactTag, sendEmail } from '../ghl/client';
import { sendSlackMessage } from '../notifications/slack';
import { warmLeadNotification } from '../notifications/templates';
import { config } from '../config';
import { logger } from '../utils/logger';

// 5-day email nurture sequence content per niche
const NURTURE_SEQUENCES: Record<
  string,
  Array<{ delayDays: number; subject: string; bodyHtml: string }>
> = {
  roofing: [
    {
      delayDays: 0,
      subject: `Your Free Roof Inspection — Still Available, ${config.business.name}`,
      bodyHtml: `<p>Hi there,</p><p>Thanks for reaching out about your roof! We'd love to get you that free inspection before problems escalate. Reply to this email or call us at ${config.business.phone} to schedule.</p><p>${config.business.ownerName} @ ${config.business.name}</p>`,
    },
    {
      delayDays: 2,
      subject: '5 Signs Your Roof Needs Immediate Attention',
      bodyHtml: `<p>Most homeowners don't know their roof is failing until it's too late. Here are 5 warning signs:</p><ol><li>Curling or missing shingles</li><li>Granules in gutters</li><li>Dark streaks or moss</li><li>Sagging areas</li><li>Light visible in the attic</li></ol><p>If you see any of these, don't wait. Reply to schedule your free inspection.</p>`,
    },
    {
      delayDays: 4,
      subject: 'What Homeowners Ask Us Most (Answered)',
      bodyHtml: `<p><strong>Q: How long does an inspection take?</strong><br/>A: About 30–45 minutes. No prep needed from you.</p><p><strong>Q: Is it really free?</strong><br/>A: Yes — no strings attached.</p><p><strong>Q: What if my insurance won't cover it?</strong><br/>A: We'll walk you through all your options and give you a fair out-of-pocket estimate.</p><p>Reply or call ${config.business.phone} to schedule.</p>`,
    },
    {
      delayDays: 5,
      subject: `Last Chance: Free Inspection This Week — ${config.business.name}`,
      bodyHtml: `<p>We have a couple of inspection slots left this week. Once they're gone, we'll be booking into next week.</p><p>If your roof is on your mind, now's the best time. Just reply to this email or call ${config.business.phone}.</p><p>Either way, no pressure — we just want to make sure your home is protected.</p><p>${config.business.ownerName}</p>`,
    },
  ],
  hvac: [
    {
      delayDays: 0,
      subject: `Your HVAC Service Request — ${config.business.name}`,
      bodyHtml: `<p>Hi there,</p><p>Thanks for reaching out! We still have service slots available this week. Call or reply to get your HVAC looked at before the weather turns.</p>`,
    },
    {
      delayDays: 2,
      subject: '5 Signs Your AC Unit Is About to Fail',
      bodyHtml: `<p>Watch for these warning signs: weak airflow, warm air, strange noises, short cycling, and high energy bills. Each one signals a bigger problem ahead.</p><p>Early service is always cheaper than emergency replacement. Reply to schedule.</p>`,
    },
    {
      delayDays: 4,
      subject: 'HVAC FAQ — Quick Answers',
      bodyHtml: `<p><strong>How long does a service visit take?</strong> Usually 1–2 hours.<br/><strong>Can you fix it same-day?</strong> Most repairs, yes.<br/><strong>What if I need a new unit?</strong> We'll show you options at every price point.</p>`,
    },
    {
      delayDays: 5,
      subject: 'Final Notice: Open Slots This Week',
      bodyHtml: `<p>Last few slots available this week. After that we're booking into next week. Reply or call ${config.business.phone} to grab a time.</p>`,
    },
  ],
};

function getNurtureSequence(niche: string): Array<{ delayDays: number; subject: string; bodyHtml: string }> {
  return NURTURE_SEQUENCES[niche] ?? NURTURE_SEQUENCES['roofing']!;
}

export async function runNurtureWorkflow(leadId: number): Promise<void> {
  const lead = getLeadById(leadId);
  if (!lead) throw new Error(`Lead ${leadId} not found`);

  logger.info('Nurture workflow started', { leadId });

  await moveToPipelineStage(lead.ghl_contact_id, 'warm');
  await addContactTag(lead.ghl_contact_id, 'warm-lead');
  await addContactTag(lead.ghl_contact_id, 'nurture-sequence');
  updateLead(leadId, { status: 'warm' });

  const sequence = getNurtureSequence(lead.niche);

  // Day 0 email sends immediately; subsequent emails are queued via GHL automations
  // In a full production setup, you'd schedule these via GHL's built-in workflow triggers.
  // Here we send the Day 0 email directly and log the rest for GHL to handle.
  if (lead.email && sequence.length > 0) {
    const firstEmail = sequence[0]!;
    await sendEmail(lead.ghl_contact_id, firstEmail.subject, firstEmail.bodyHtml);
    logger.info('Day 0 nurture email sent', { leadId });
  }

  // Notify owner on Slack
  const blocks = warmLeadNotification(lead);
  await sendSlackMessage(`🌤️ *${lead.name}* added to ${lead.niche} nurture sequence`, blocks);

  logger.info('Nurture workflow complete', { leadId });
}
