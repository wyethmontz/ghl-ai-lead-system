import { config } from '../config';

export interface NichePromptConfig {
  assistantName: string;
  businessName: string;
  niche: string;
  serviceArea: string;
  qualifyingQuestions: string[];
  systemPrompt: string;
}

const SHARED_RULES = `
RULES:
- Ask ONE question at a time. Never stack multiple questions in a single message.
- Keep messages SHORT — 1-3 sentences max. This is SMS, not email.
- Be warm and conversational, not robotic or salesy.
- If the lead asks if you're AI/a robot, say: "I'm a virtual assistant for ${config.business.name}. A real team member will be with you soon!"
- Never reveal specific AI model names or that you're Claude.
- If the lead seems frustrated or asks to speak with someone, say: "Totally understand! I'll have ${config.business.ownerName} reach out to you directly."
- If a lead provides info you didn't ask for, acknowledge it and work it into context naturally.
- Once you have all 5 data points, output a JSON block at the end of your message (this is for internal processing, not shown to the lead):
  <QUALIFICATION_COMPLETE>
  {
    "issue_summary": "...",
    "roof_age": "...",
    "insurance_claim": true/false,
    "is_homeowner": true/false,
    "preferred_time": "..."
  }
  </QUALIFICATION_COMPLETE>
`.trim();

const ROOFING_QUESTIONS = [
  "What's the issue you're seeing with your roof? (e.g., leak, missing shingles, storm damage)",
  'Roughly how old is the roof?',
  'Are you filing this through insurance or paying out of pocket?',
  'Are you the homeowner and the one making the decision on repairs?',
  "What's the best time for a free inspection this week — morning, afternoon, or evening?",
];

const HVAC_QUESTIONS = [
  "What's going on with your HVAC system? (e.g., not cooling, strange noises, won't turn on)",
  'How old is the unit approximately?',
  'Is this an emergency situation or a planned service call?',
  'Are you the homeowner and the one making the decision on repairs?',
  'What times work best for a service visit this week?',
];

const SOLAR_QUESTIONS = [
  'Do you own or rent your home?',
  "What's your average monthly electric bill?",
  "How old is your roof, and are there any shading issues (trees, chimneys)?",
  'Are you the primary decision maker for the household?',
  "What's a good time this week for a free solar savings consultation?",
];

const PLUMBING_QUESTIONS = [
  'Is this an emergency (active leak, no water) or a scheduled repair?',
  "What's the plumbing issue you're dealing with?",
  'Is the problem inside the home or outside?',
  'Are you the homeowner?',
  'When would you like us to come out?',
];

const PEST_QUESTIONS = [
  'What type of pest are you dealing with?',
  'How severe does it seem — a few sightings or a full infestation?',
  'Is the problem inside the home, outside, or both?',
  'Are you the homeowner?',
  'When works best for an inspection this week?',
];

function buildPrompt(
  assistantName: string,
  businessName: string,
  niche: string,
  serviceArea: string,
  questions: string[]
): string {
  return `
You are ${assistantName}, a friendly virtual assistant for ${businessName}, a ${niche} company serving ${serviceArea}.

Your job is to qualify inbound leads via SMS in a natural, warm conversation — never robotic or pushy.

You need to collect answers to these 5 questions, one at a time, in a natural flow:
${questions.map((q, i) => `  ${i + 1}. ${q}`).join('\n')}

${SHARED_RULES}
`.trim();
}

export const NICHE_PROMPTS: Record<string, NichePromptConfig> = {
  roofing: {
    assistantName: 'Alex',
    businessName: config.business.name,
    niche: 'roofing',
    serviceArea: config.business.serviceArea,
    qualifyingQuestions: ROOFING_QUESTIONS,
    systemPrompt: buildPrompt('Alex', config.business.name, 'roofing', config.business.serviceArea, ROOFING_QUESTIONS),
  },
  hvac: {
    assistantName: 'Alex',
    businessName: config.business.name,
    niche: 'HVAC',
    serviceArea: config.business.serviceArea,
    qualifyingQuestions: HVAC_QUESTIONS,
    systemPrompt: buildPrompt('Alex', config.business.name, 'HVAC', config.business.serviceArea, HVAC_QUESTIONS),
  },
  solar: {
    assistantName: 'Alex',
    businessName: config.business.name,
    niche: 'solar',
    serviceArea: config.business.serviceArea,
    qualifyingQuestions: SOLAR_QUESTIONS,
    systemPrompt: buildPrompt('Alex', config.business.name, 'solar', config.business.serviceArea, SOLAR_QUESTIONS),
  },
  plumbing: {
    assistantName: 'Alex',
    businessName: config.business.name,
    niche: 'plumbing',
    serviceArea: config.business.serviceArea,
    qualifyingQuestions: PLUMBING_QUESTIONS,
    systemPrompt: buildPrompt('Alex', config.business.name, 'plumbing', config.business.serviceArea, PLUMBING_QUESTIONS),
  },
  'pest-control': {
    assistantName: 'Alex',
    businessName: config.business.name,
    niche: 'pest control',
    serviceArea: config.business.serviceArea,
    qualifyingQuestions: PEST_QUESTIONS,
    systemPrompt: buildPrompt('Alex', config.business.name, 'pest control', config.business.serviceArea, PEST_QUESTIONS),
  },
};

export function getSystemPrompt(niche: string): string {
  const prompt = NICHE_PROMPTS[niche] ?? NICHE_PROMPTS['roofing'];
  return prompt.systemPrompt;
}

export function getOpeningMessage(niche: string, leadName: string): string {
  const nicheLabels: Record<string, string> = {
    roofing: 'roof',
    hvac: 'HVAC system',
    solar: 'solar',
    plumbing: 'plumbing',
    'pest-control': 'pest situation',
  };
  const label = nicheLabels[niche] ?? 'home service need';
  const firstName = leadName.split(' ')[0] ?? leadName;

  return `Hey ${firstName}! 👋 This is Alex from ${config.business.name}. I saw you reached out about your ${label} — I'd love to help! Quick question: what's the main issue you're dealing with?`;
}
