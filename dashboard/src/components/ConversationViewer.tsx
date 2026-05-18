import { useState, useEffect } from 'react';
import type { Lead } from '../App';

interface Message {
  id: number;
  lead_id: number;
  role: 'user' | 'assistant' | 'system';
  message: string;
  timestamp: string;
}

interface Props {
  lead: Lead;
  onViewSummary: () => void;
}

function StatusBadge({ status }: { status: string }) {
  const colorMap: Record<string, string> = {
    hot: 'bg-amber-900 text-amber-300',
    warm: 'bg-yellow-900 text-yellow-300',
    booked: 'bg-green-900 text-green-300',
    qualifying: 'bg-blue-900 text-blue-300',
    disqualified: 'bg-slate-800 text-slate-400',
    new: 'bg-slate-800 text-slate-300',
    cold: 'bg-slate-800 text-slate-400',
  };
  const cls = colorMap[status] ?? 'bg-slate-800 text-slate-300';
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cls}`}>
      {status.toUpperCase()}
    </span>
  );
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
    day: 'numeric',
  });
}

export default function ConversationViewer({ lead, onViewSummary }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/leads/${lead.id}/conversation`)
      .then((r) => r.json())
      .then((data: Message[]) => {
        setMessages(data);
        setLoading(false);
      })
      .catch(() => {
        // Demo mode fallback
        setMessages([
          { id: 1, lead_id: lead.id, role: 'assistant', message: `Hey ${lead.name.split(' ')[0]}! 👋 This is Alex from Peak Home Services. I saw you reached out about your roof — I'd love to help! Quick question: what's the main issue you're dealing with?`, timestamp: new Date(Date.now() - 600_000).toISOString() },
          { id: 2, lead_id: lead.id, role: 'user', message: 'We had a big hailstorm last week and I noticed some missing shingles and a small leak in the corner of my master bedroom.', timestamp: new Date(Date.now() - 540_000).toISOString() },
          { id: 3, lead_id: lead.id, role: 'assistant', message: "Oh wow, that sounds like it needs attention sooner than later! A leak and missing shingles after hail is a classic combo. How old is the roof approximately?", timestamp: new Date(Date.now() - 480_000).toISOString() },
          { id: 4, lead_id: lead.id, role: 'user', message: "The house was built in 2008, so maybe 16 years old? We've never replaced it.", timestamp: new Date(Date.now() - 420_000).toISOString() },
          { id: 5, lead_id: lead.id, role: 'assistant', message: "Good to know! Are you planning to file an insurance claim for the storm damage, or are you looking at paying out of pocket?", timestamp: new Date(Date.now() - 360_000).toISOString() },
          { id: 6, lead_id: lead.id, role: 'user', message: "Definitely insurance. We've been paying premiums forever, might as well use it!", timestamp: new Date(Date.now() - 300_000).toISOString() },
          { id: 7, lead_id: lead.id, role: 'assistant', message: "Smart! Insurance claims are totally our wheelhouse. Just to make sure we're talking to the right person — are you the homeowner who'd be signing off on any repairs?", timestamp: new Date(Date.now() - 240_000).toISOString() },
          { id: 8, lead_id: lead.id, role: 'user', message: "Yes, it's our home, me and my wife are both on the title.", timestamp: new Date(Date.now() - 180_000).toISOString() },
          { id: 9, lead_id: lead.id, role: 'assistant', message: "Perfect! Last question — what's the best time for one of our inspectors to come out this week? Morning, afternoon, or evening?", timestamp: new Date(Date.now() - 120_000).toISOString() },
          { id: 10, lead_id: lead.id, role: 'user', message: "Morning works best, like before noon if possible.", timestamp: new Date(Date.now() - 60_000).toISOString() },
        ]);
        setLoading(false);
      });
  }, [lead.id]);

  return (
    <div className="bg-[#0d1526] border border-slate-800 rounded-xl overflow-hidden max-w-2xl">
      {/* Lead header */}
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white">{lead.name}</h2>
            <StatusBadge status={lead.status} />
          </div>
          <p className="text-xs text-slate-500 font-mono mt-0.5">{lead.phone}</p>
        </div>
        <div className="flex items-center gap-3">
          {lead.score > 0 && (
            <div className="text-right">
              <p className="text-lg font-bold text-amber-400 font-mono">{lead.score}/10</p>
              <p className="text-xs text-slate-500">lead score</p>
            </div>
          )}
          {(lead.status === 'hot' || lead.status === 'booked') && (
            <button
              onClick={onViewSummary}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs rounded-lg font-medium transition-colors"
            >
              Pre-Call Brief →
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="p-5 space-y-4 max-h-[500px] overflow-y-auto scrollbar-thin">
        {loading ? (
          <p className="text-slate-600 text-sm text-center py-8">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <p className="text-slate-600 text-sm text-center py-8">No messages yet</p>
        ) : (
          messages
            .filter((m) => m.role !== 'system')
            .map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'assistant' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                    msg.role === 'assistant'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-slate-800 text-slate-200 rounded-bl-sm'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.message}</p>
                  <p className={`text-xs mt-1 ${msg.role === 'assistant' ? 'text-blue-200' : 'text-slate-500'}`}>
                    {msg.role === 'assistant' ? 'AI' : lead.name.split(' ')[0]} · {formatTime(msg.timestamp)}
                  </p>
                </div>
              </div>
            ))
        )}
      </div>
    </div>
  );
}
