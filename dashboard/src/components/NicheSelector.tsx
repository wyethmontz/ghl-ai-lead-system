interface Props {
  value: string;
  onChange: (niche: string) => void;
}

const NICHES = [
  { value: 'all',          label: 'All Niches',    icon: '🏠' },
  { value: 'roofing',      label: 'Roofing',       icon: '🏚️' },
  { value: 'hvac',         label: 'HVAC',          icon: '❄️' },
  { value: 'solar',        label: 'Solar',         icon: '☀️' },
  { value: 'plumbing',     label: 'Plumbing',      icon: '🔧' },
  { value: 'pest-control', label: 'Pest Control',  icon: '🐛' },
];

export default function NicheSelector({ value, onChange }: Props) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-1.5 pr-8 cursor-pointer focus:outline-none focus:border-blue-600 transition-colors"
      >
        {NICHES.map((n) => (
          <option key={n.value} value={n.value}>
            {n.icon} {n.label}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center">
        <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}
