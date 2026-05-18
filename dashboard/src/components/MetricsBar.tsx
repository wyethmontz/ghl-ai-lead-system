import type { DailyStats } from '../App';

interface Props {
  stats: DailyStats;
}

interface MetricTileProps {
  label: string;
  value: string | number;
  color: string;
  subtext?: string;
}

function MetricTile({ label, value, color, subtext }: MetricTileProps) {
  return (
    <div className="bg-[#0d1526] border border-slate-800 rounded-lg px-5 py-4 flex-1 min-w-[120px]">
      <p className="text-xs text-slate-500 uppercase tracking-widest font-mono">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
      {subtext && <p className="text-xs text-slate-600 mt-1">{subtext}</p>}
    </div>
  );
}

export default function MetricsBar({ stats }: Props) {
  const qualRate = stats.total > 0
    ? Math.round((stats.qualified / stats.total) * 100)
    : 0;

  return (
    <div className="px-6 py-4 flex gap-3 overflow-x-auto">
      <MetricTile
        label="Leads Today"
        value={stats.total}
        color="text-white"
        subtext={stats.date}
      />
      <MetricTile
        label="Qualified"
        value={stats.qualified}
        color="text-blue-400"
        subtext={`${qualRate}% rate`}
      />
      <MetricTile
        label="Booked"
        value={stats.booked}
        color="text-green-400"
        subtext="inspections"
      />
      <MetricTile
        label="Disqualified"
        value={stats.cold}
        color="text-slate-500"
        subtext="saved follow-up time"
      />
      <MetricTile
        label="Avg Score"
        value={`${stats.avg_score ?? 0}/10`}
        color="text-amber-400"
        subtext="lead quality"
      />
    </div>
  );
}
