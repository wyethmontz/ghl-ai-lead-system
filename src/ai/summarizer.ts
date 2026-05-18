import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import { getConversation } from '../db/conversations';
import type { Lead } from '../db/leads';
import { logger } from '../utils/logger';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

export interface PreCallSummary {
  leadName: string;
  phone: string;
  scoreLabel: string;
  score: number;
  issueSummary: string;
  isInsuranceClaim: boolean;
  urgencyLevel: string;
  preferredTime: string;
  talkingPoints: string[];
  redFlags: string[];
  fullSummaryText: string;
}

const SUMMARIZER_SYSTEM = `
You are a CRM assistant for a home services company. Your job is to create concise,
actionable pre-call briefs for sales reps. These reps have 60 seconds to scan before
dialing — every word must count.

Output valid JSON with exactly this shape:
{
  "issueSummary": "2-sentence description of the problem and urgency",
  "urgencyLevel": "High | Medium | Low",
  "talkingPoints": ["3-5 bullet points the rep should lead with"],
  "redFlags": ["Any concerns, objections to pre-empt, or disqualifiers — empty array if none"]
}
`.trim();

export async function generatePreCallSummary(lead: Lead): Promise<PreCallSummary> {
  const messages = getConversation(lead.id);
  const transcript = messages
    .map((m) => `${m.role === 'user' ? 'LEAD' : 'AI'}: ${m.message}`)
    .join('\n');

  const userPrompt = `
Lead: ${lead.name} | Phone: ${lead.phone} | Niche: ${lead.niche}
Score: ${lead.score}/10 (${lead.score_label})
Insurance claim: ${lead.insurance_claim ? 'Yes' : 'No'} | Homeowner: ${lead.is_homeowner ? 'Yes' : 'No'}
Issue: ${lead.issue_summary ?? 'Not collected'}
Preferred time: ${lead.preferred_time ?? 'Not specified'}

CONVERSATION TRANSCRIPT:
${transcript}

Generate the pre-call brief JSON.
`.trim();

  const response = await client.messages.create({
    model: config.anthropic.model,
    max_tokens: 600,
    system: SUMMARIZER_SYSTEM,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const rawText = response.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  let parsed: {
    issueSummary: string;
    urgencyLevel: string;
    talkingPoints: string[];
    redFlags: string[];
  };

  try {
    // Handle code-fenced JSON responses
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]+?)\s*```/) ?? [null, rawText];
    parsed = JSON.parse(jsonMatch[1] ?? rawText);
  } catch {
    logger.warn('Could not parse summarizer JSON, using fallback', { leadId: lead.id });
    parsed = {
      issueSummary: lead.issue_summary ?? 'No summary available',
      urgencyLevel: lead.score >= 8 ? 'High' : lead.score >= 5 ? 'Medium' : 'Low',
      talkingPoints: ['Review the conversation transcript for details'],
      redFlags: [],
    };
  }

  const fullSummaryText = `
PRE-CALL BRIEF — ${lead.name}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📞 ${lead.phone}
🏠 Homeowner: ${lead.is_homeowner ? 'Yes' : 'No'} | Insurance: ${lead.insurance_claim ? 'Yes' : 'No'}
🌡️  Urgency: ${parsed.urgencyLevel} | Score: ${lead.score}/10 (${lead.score_label.toUpperCase()})

ISSUE: ${parsed.issueSummary}

TALKING POINTS:
${parsed.talkingPoints.map((p) => `  • ${p}`).join('\n')}
${parsed.redFlags.length > 0 ? `\n⚠️  RED FLAGS:\n${parsed.redFlags.map((f) => `  • ${f}`).join('\n')}` : ''}
`.trim();

  logger.info(`Pre-call summary generated for lead ${lead.id}`);

  return {
    leadName: lead.name,
    phone: lead.phone,
    scoreLabel: lead.score_label,
    score: lead.score,
    issueSummary: parsed.issueSummary,
    isInsuranceClaim: lead.insurance_claim === 1,
    urgencyLevel: parsed.urgencyLevel,
    preferredTime: lead.preferred_time ?? 'Not specified',
    talkingPoints: parsed.talkingPoints,
    redFlags: parsed.redFlags,
    fullSummaryText,
  };
}
