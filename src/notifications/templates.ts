import type { PreCallSummary } from '../ai/summarizer';
import type { Lead } from '../db/leads';

export function hotLeadNotification(summary: PreCallSummary, appointmentTime: string): object[] {
  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: '🔥 HOT LEAD BOOKED — Call scheduled!' },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Name:*\n${summary.leadName}` },
        { type: 'mrkdwn', text: `*Phone:*\n${summary.phone}` },
        { type: 'mrkdwn', text: `*Score:*\n${summary.score}/10 (${summary.scoreLabel.toUpperCase()})` },
        { type: 'mrkdwn', text: `*Appointment:*\n${appointmentTime}` },
        { type: 'mrkdwn', text: `*Insurance:*\n${summary.isInsuranceClaim ? 'Yes ✅' : 'No'}` },
        { type: 'mrkdwn', text: `*Urgency:*\n${summary.urgencyLevel}` },
      ],
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: `*Issue:*\n${summary.issueSummary}` },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Talking Points:*\n${summary.talkingPoints.map((p) => `• ${p}`).join('\n')}`,
      },
    },
    ...(summary.redFlags.length > 0
      ? [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*⚠️ Red Flags:*\n${summary.redFlags.map((f) => `• ${f}`).join('\n')}`,
            },
          },
        ]
      : []),
    { type: 'divider' },
  ];
}

export function warmLeadNotification(lead: Lead): object[] {
  return [
    {
      type: 'header',
      text: { type: 'plain_text', text: '🌤️ Warm Lead — Added to Nurture Sequence' },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Name:*\n${lead.name}` },
        { type: 'mrkdwn', text: `*Phone:*\n${lead.phone}` },
        { type: 'mrkdwn', text: `*Score:*\n${lead.score}/10` },
        { type: 'mrkdwn', text: `*Issue:*\n${lead.issue_summary ?? 'Not collected'}` },
      ],
    },
  ];
}

export function dailyReportMessage(stats: {
  total: number;
  qualified: number;
  booked: number;
  cold: number;
  avg_score: number;
  date: string;
}): string {
  const qualRate = stats.total > 0 ? Math.round((stats.qualified / stats.total) * 100) : 0;
  return (
    `📊 *Daily Lead Report — ${stats.date}*\n\n` +
    `• Total leads: ${stats.total}\n` +
    `• Qualified: ${stats.qualified} (${qualRate}%)\n` +
    `• Booked: ${stats.booked}\n` +
    `• Disqualified/Cold: ${stats.cold}\n` +
    `• Avg score: ${stats.avg_score ?? 0}/10`
  );
}
