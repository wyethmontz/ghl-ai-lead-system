export type ScoreLabel = 'hot' | 'warm' | 'cold' | 'unscored';

export interface ScoringInput {
  is_homeowner: boolean;
  insurance_claim: boolean;
  issue_summary: string | null;
  preferred_time: string | null;
  messageCount: number;
  niche?: string;
}

export interface ScoreResult {
  score: number;
  label: ScoreLabel;
  reasons: string[];
}

const URGENCY_KEYWORDS = [
  'leak', 'leaking', 'damaged', 'storm', 'hail', 'hurricane', 'flood', 'emergency',
  'urgent', 'asap', 'broken', 'missing', 'collapsed', 'crack', 'hole',
];

const NEGATIVE_KEYWORDS = [
  'renter', 'renting', 'landlord', 'just browsing', 'not sure', 'maybe next year',
  'just looking', 'not ready', 'no damage',
];

function hasUrgency(text: string): boolean {
  const lower = text.toLowerCase();
  return URGENCY_KEYWORDS.some((kw) => lower.includes(kw));
}

function hasNegative(text: string): boolean {
  const lower = text.toLowerCase();
  return NEGATIVE_KEYWORDS.some((kw) => lower.includes(kw));
}

export function scoreLead(input: ScoringInput): ScoreResult {
  let score = 0;
  const reasons: string[] = [];

  // Homeowner is the single most important factor — only homeowners can authorize work
  if (input.is_homeowner) {
    score += 3;
    reasons.push('Homeowner confirmed');
  } else {
    score -= 2;
    reasons.push('Not homeowner — cannot authorize repairs');
  }

  // Insurance claims are typically higher-ticket jobs ($8k–$25k vs $2k–$8k)
  if (input.insurance_claim) {
    score += 3;
    reasons.push('Insurance claim — high-ticket potential');
  } else {
    score += 1;
    reasons.push('Out-of-pocket payment');
  }

  // Has a specific time in mind — signals intent and urgency
  if (input.preferred_time && input.preferred_time.length > 2) {
    score += 2;
    reasons.push('Has available time this week');
  }

  // Urgency signals from the issue description
  if (input.issue_summary) {
    if (hasUrgency(input.issue_summary)) {
      score += 2;
      reasons.push('Urgent/damage keywords in issue description');
    }
    if (hasNegative(input.issue_summary)) {
      score -= 3;
      reasons.push('Disqualifying language detected');
    }
  }

  // Ghost penalty — didn't respond to 3+ outreach attempts
  if (input.messageCount > 6 && !input.preferred_time) {
    score -= 2;
    reasons.push('Low engagement — multiple messages unanswered');
  }

  // Clamp between 1–10
  score = Math.max(1, Math.min(10, score));

  let label: ScoreLabel;
  if (score >= 8) {
    label = 'hot';
  } else if (score >= 5) {
    label = 'warm';
  } else {
    label = 'cold';
  }

  return { score, label, reasons };
}
