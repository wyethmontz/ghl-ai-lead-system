import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import { getSystemPrompt } from './prompts';
import { addMessage, getConversationForClaude } from '../db/conversations';
import { updateLead, type UpdateLeadInput } from '../db/leads';
import { logger } from '../utils/logger';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

export interface QualificationData {
  issue_summary?: string;
  roof_age?: string;
  insurance_claim?: boolean;
  is_homeowner?: boolean;
  preferred_time?: string;
}

export interface QualifierResult {
  responseText: string;
  qualificationComplete: boolean;
  extractedData: QualificationData;
}

// Parses the <QUALIFICATION_COMPLETE>{...}</QUALIFICATION_COMPLETE> block the AI may emit
function extractQualificationBlock(text: string): QualificationData | null {
  const match = text.match(/<QUALIFICATION_COMPLETE>\s*([\s\S]*?)\s*<\/QUALIFICATION_COMPLETE>/);
  if (!match?.[1]) return null;
  try {
    return JSON.parse(match[1]) as QualificationData;
  } catch {
    logger.warn('Failed to parse qualification block', { raw: match[1] });
    return null;
  }
}

// Strips the internal qualification block before sending the message to the lead
function stripQualificationBlock(text: string): string {
  return text.replace(/<QUALIFICATION_COMPLETE>[\s\S]*?<\/QUALIFICATION_COMPLETE>/g, '').trim();
}

export async function runQualifier(
  leadId: number,
  niche: string,
  incomingMessage: string
): Promise<QualifierResult> {
  // Persist the lead's message
  addMessage(leadId, 'user', incomingMessage);

  const history = getConversationForClaude(leadId);
  const systemPrompt = getSystemPrompt(niche);

  const response = await client.messages.create({
    model: config.anthropic.model,
    max_tokens: 512,
    system: systemPrompt,
    messages: history,
  });

  const rawText = response.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  const extractedData = extractQualificationBlock(rawText) ?? {};
  const responseText = stripQualificationBlock(rawText);
  const qualificationComplete = Object.keys(extractedData).length > 0;

  // Persist the assistant's reply (stripped version — no internal JSON)
  addMessage(leadId, 'assistant', responseText);

  // Persist any structured data Claude extracted from the conversation
  if (qualificationComplete) {
    const update: UpdateLeadInput = {};
    if (extractedData.issue_summary) update.issue_summary = extractedData.issue_summary;
    if (extractedData.roof_age) update.roof_age = extractedData.roof_age;
    if (extractedData.insurance_claim !== undefined) {
      update.insurance_claim = extractedData.insurance_claim ? 1 : 0;
    }
    if (extractedData.is_homeowner !== undefined) {
      update.is_homeowner = extractedData.is_homeowner ? 1 : 0;
    }
    if (extractedData.preferred_time) update.preferred_time = extractedData.preferred_time;
    updateLead(leadId, update);
  }

  logger.info('Qualifier ran', { leadId, qualificationComplete, tokens: response.usage.input_tokens + response.usage.output_tokens });

  return { responseText, qualificationComplete, extractedData };
}

export async function generateFirstMessage(
  leadId: number,
  _niche: string,
  openingMessage: string
): Promise<string> {
  // Log the synthetic "first message" so history is seeded correctly
  addMessage(leadId, 'assistant', openingMessage);
  return openingMessage;
}
