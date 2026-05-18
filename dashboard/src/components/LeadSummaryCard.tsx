import { useState } from 'react';
import type { Lead } from '../App';

interface Props {
  lead: Lead;
}

export default function LeadSummaryCard({ lead }: Props) {
  const [copied, setCopied] = useState(false);

  const isInsurance = lead.insurance_claim === 1;
  const isHomeowner = lead.is_homeowner === 1;
  const urgency = lead.score >= 8 ? 'High' : lead.score >= 5 ? 'Medium' : 'Low';
  const urgencyColor = urgency === 'High' ? 'text-red-400' : urgency === 'Medium' ? 'text-amber-400' : 'text-slate-400';

  const summaryText = `PRE-CALL BRIEF — ${lead.name}
─────────────────────────────
Phone: ${lead.phone}
Score: ${lead.score}/10 (${lead.score_label.toUpperCase()})
Homeowner: ${isHomeowner ? 'Yes' : 'No'} | Insurance: ${isInsurance ? 'Yes' : 'No'}
Urgency: ${urgency}

Issue: ${lead.issue_summary ?? 'Not collected'}
Preferred Time: ${lead.preferred_time ?? 'Not specified'}

Suggested Talking Points:
• ${isInsurance ? 'Lead with insurance claim process — no out-of-pocket cost to them' : 'Competitive pricing, transparent quote'}
• ${lead.score >= 8 ? 'They\'re motivated — close for the inspection today' : 'Build trust first, don\'t rush'}
• Reference their issue: "${lead.issue_summary ?? 'storm damage'}"
• Confirm appointment time: ${lead.preferred_time ?? 'TBD'}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#0d1526] border border-slate-800 rounded-xl max-w-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white">Pre-Call Brief</h2>
          <p className="text-xs text-slate-500 mt-0.5">Show this before dialing</p>
        </div>
        <button
          onClick={() => void handleCopy()}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            copied ? 'bg-green-700 text-green-200' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          {copied ? '✓ Copied!' : 'Copy to Clipboard'}
        </button>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Lead identity */}
        <div className="grid grid-cols-2 gap-3">
          <Cell label="Name" value={lead.name} />
          <Cell label="Phone" value={lead.phone} mono />
          <Cell label="Score" value={`${lead.score}/10 — ${lead.score_label.toUpperCase()}`} highlight={lead.score >= 8 ? 'amber' : lead.score >= 5 ? 'blue' : 'gray'} />
          <Cell label="Urgency" value={urgency} className={urgencyColor} />
          <Cell label="Homeowner" value={isHomeowner ? 'Yes ✓' : 'No ✗'} className={isHomeowner ? 'text-green-400' : 'text-red-400'} />
          <Cell label="Insurance" value={isInsurance ? 'Yes ✓ (higher ticket)' : 'Out of pocket'} className={isInsurance ? 'text-green-400' : 'text-slate-300'} />
        </div>

        {/* Issue */}
        <div className="bg-slate-900 rounded-lg p-3 border border-slate-800">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Issue Summary</p>
          <p className="text-sm text-slate-200 leading-relaxed">
            {lead.issue_summary ?? <span className="italic text-slate-500">Not yet collected</span>}
          </p>
        </div>

        {/* Preferred time */}
        <div className="bg-slate-900 rounded-lg p-3 border border-slate-800">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Preferred Appointment Time</p>
          <p className="text-sm text-slate-200">
            {lead.preferred_time ?? <span className="italic text-slate-500">Not yet specified</span>}
          </p>
        </div>

        {/* Talking points */}
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Suggested Talking Points</p>
          <ul className="space-y-1.5">
            {isInsurance && (
              <TalkingPoint text="Lead with the insurance claim process — this costs them nothing out of pocket" />
            )}
            {lead.score >= 8 && (
              <TalkingPoint text="High intent lead — close for the inspection appointment in this call" />
            )}
            {lead.issue_summary && (
              <TalkingPoint text={`Reference their specific issue: "${lead.issue_summary}"`} />
            )}
            <TalkingPoint text={`Confirm availability: ${lead.preferred_time ?? 'ask for a time'}`} />
            {!isInsurance && (
              <TalkingPoint text="Emphasize transparent pricing, no surprise fees" />
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Cell({
  label,
  value,
  mono = false,
  highlight,
  className = '',
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: 'amber' | 'blue' | 'gray';
  className?: string;
}) {
  const highlightClass = highlight === 'amber' ? 'text-amber-400' : highlight === 'blue' ? 'text-blue-400' : 'text-slate-400';
  return (
    <div className="bg-slate-900 rounded-lg px-3 py-2 border border-slate-800">
      <p className="text-xs text-slate-600 uppercase tracking-wider">{label}</p>
      <p className={`text-sm mt-0.5 ${mono ? 'font-mono' : ''} ${highlight ? highlightClass : ''} ${className}`}>
        {value}
      </p>
    </div>
  );
}

function TalkingPoint({ text }: { text: string }) {
  return (
    <li className="flex gap-2 items-start text-sm text-slate-300">
      <span className="text-blue-400 mt-0.5 shrink-0">•</span>
      <span>{text}</span>
    </li>
  );
}
