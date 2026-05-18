import { useState, useEffect, useCallback } from 'react';
import MetricsBar from './components/MetricsBar';
import LeadBoard from './components/LeadBoard';
import ConversationViewer from './components/ConversationViewer';
import LeadSummaryCard from './components/LeadSummaryCard';
import NicheSelector from './components/NicheSelector';

export interface Lead {
  id: number;
  ghl_contact_id: string;
  name: string;
  phone: string;
  email: string;
  niche: string;
  status: string;
  score: number;
  score_label: string;
  issue_summary: string | null;
  insurance_claim: number;
  is_homeowner: number;
  preferred_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyStats {
  total: number;
  qualified: number;
  booked: number;
  cold: number;
  avg_score: number;
  date: string;
}

type ActiveView = 'board' | 'conversation' | 'summary';

export default function App() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<DailyStats | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('board');
  const [niche, setNiche] = useState('roofing');

  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch('/api/leads');
      const data = await res.json() as Lead[];
      setLeads(data);
    } catch {
      // API not connected in demo mode — use mock data
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/daily-stats');
      const data = await res.json() as DailyStats;
      setStats(data);
    } catch {
      // Fallback demo stats
      setStats({ total: 12, qualified: 7, booked: 3, cold: 2, avg_score: 6.8, date: new Date().toISOString().split('T')[0]! });
    }
  }, []);

  useEffect(() => {
    void fetchLeads();
    void fetchStats();
    // Poll every 30 seconds for live updates
    const interval = setInterval(() => {
      void fetchLeads();
      void fetchStats();
    }, 30_000);
    return () => clearInterval(interval);
  }, [fetchLeads, fetchStats]);

  const filteredLeads = niche === 'all' ? leads : leads.filter((l) => l.niche === niche);

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-slate-200">
      {/* Top Navigation */}
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            ⚡ Peak Home Services
          </h1>
          <p className="text-xs text-slate-500 font-mono mt-0.5">AI Lead Command Center</p>
        </div>
        <div className="flex items-center gap-4">
          <NicheSelector value={niche} onChange={setNiche} />
          <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" title="System online" />
        </div>
      </header>

      {/* Metrics Bar */}
      {stats && <MetricsBar stats={stats} />}

      {/* View Toggle */}
      {selectedLead && (
        <div className="px-6 pt-4 flex gap-2">
          <button
            onClick={() => setActiveView('board')}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${activeView === 'board' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
          >
            Pipeline
          </button>
          <button
            onClick={() => setActiveView('conversation')}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${activeView === 'conversation' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
          >
            Conversation
          </button>
          <button
            onClick={() => setActiveView('summary')}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${activeView === 'summary' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
          >
            Pre-Call Brief
          </button>
          <button
            onClick={() => { setSelectedLead(null); setActiveView('board'); }}
            className="ml-auto px-3 py-1.5 rounded text-sm text-slate-500 hover:text-white"
          >
            ✕ Close
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="px-6 py-4">
        {(!selectedLead || activeView === 'board') && (
          <LeadBoard
            leads={filteredLeads}
            onSelectLead={(lead) => {
              setSelectedLead(lead);
              setActiveView('conversation');
            }}
          />
        )}
        {selectedLead && activeView === 'conversation' && (
          <ConversationViewer
            lead={selectedLead}
            onViewSummary={() => setActiveView('summary')}
          />
        )}
        {selectedLead && activeView === 'summary' && (
          <LeadSummaryCard lead={selectedLead} />
        )}
      </main>
    </div>
  );
}
