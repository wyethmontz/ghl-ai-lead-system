import type { Lead } from '../App';

const COLUMNS: Array<{ status: string; label: string; color: string; dotColor: string }> = [
  { status: 'new',          label: 'New',          color: 'border-slate-700',  dotColor: 'bg-slate-500' },
  { status: 'qualifying',   label: 'Qualifying',   color: 'border-blue-800',   dotColor: 'bg-blue-400' },
  { status: 'hot',          label: '🔥 Hot',       color: 'border-amber-700',  dotColor: 'bg-amber-400' },
  { status: 'warm',         label: '🌤 Warm',      color: 'border-yellow-700', dotColor: 'bg-yellow-400' },
  { status: 'booked',       label: '✅ Booked',    color: 'border-green-700',  dotColor: 'bg-green-400' },
  { status: 'disqualified', label: 'Disqualified', color: 'border-slate-800',  dotColor: 'bg-slate-700' },
];

interface LeadCardProps {
  lead: Lead;
  onClick: () => void;
}

function timeSince(isoDate: string): string {
  const now = Date.now();
  const then = new Date(isoDate).getTime();
  const diff = Math.floor((now - then) / 60_000);
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

function ScoreBadge({ score, label }: { score: number; label: string }) {
  const colorMap: Record<string, string> = {
    hot: 'bg-amber-900 text-amber-300 border-amber-700',
    warm: 'bg-yellow-900 text-yellow-300 border-yellow-700',
    cold: 'bg-slate-800 text-slate-400 border-slate-700',
    unscored: 'bg-slate-800 text-slate-500 border-slate-700',
  };
  const cls = colorMap[label] ?? colorMap['unscored']!;
  return (
    <span className={`text-xs px-2 py-0.5 rounded border font-mono ${cls}`}>
      {score > 0 ? `${score}/10` : '—'}
    </span>
  );
}

function LeadCard({ lead, onClick }: LeadCardProps) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-[#111d35] border border-slate-800 hover:border-blue-700 rounded-lg p-3 transition-colors group"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors truncate">
            {lead.name || 'Unknown'}
          </p>
          <p className="text-xs text-slate-500 font-mono mt-0.5">{lead.phone}</p>
        </div>
        <ScoreBadge score={lead.score} label={lead.score_label} />
      </div>
      {lead.issue_summary && (
        <p className="text-xs text-slate-400 mt-2 line-clamp-2">{lead.issue_summary}</p>
      )}
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs text-slate-600 capitalize">{lead.niche}</span>
        <span className="text-xs text-slate-600">{timeSince(lead.updated_at)}</span>
      </div>
    </button>
  );
}

interface Props {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
}

export default function LeadBoard({ leads, onSelectLead }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-2">
      {COLUMNS.map((col) => {
        const colLeads = leads.filter((l) => l.status === col.status);
        return (
          <div key={col.status} className={`flex flex-col border-t-2 ${col.color} rounded-b-lg`}>
            {/* Column header */}
            <div className="flex items-center gap-2 py-2 px-1 mb-2">
              <div className={`h-2 w-2 rounded-full ${col.dotColor}`} />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {col.label}
              </span>
              <span className="ml-auto text-xs text-slate-600 font-mono">{colLeads.length}</span>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-2 min-h-[100px]">
              {colLeads.length === 0 ? (
                <p className="text-xs text-slate-700 text-center py-4 italic">empty</p>
              ) : (
                colLeads.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} onClick={() => onSelectLead(lead)} />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
