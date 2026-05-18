import { getDb, type ConversationRole } from './schema';

export interface ConversationMessage {
  id: number;
  lead_id: number;
  role: ConversationRole;
  message: string;
  timestamp: string;
}

export function addMessage(leadId: number, role: ConversationRole, message: string): ConversationMessage {
  const stmt = getDb().prepare(`
    INSERT INTO conversations (lead_id, role, message)
    VALUES (?, ?, ?)
    RETURNING *
  `);
  return stmt.get(leadId, role, message) as ConversationMessage;
}

export function getConversation(leadId: number): ConversationMessage[] {
  return getDb()
    .prepare('SELECT * FROM conversations WHERE lead_id = ? ORDER BY timestamp ASC')
    .all(leadId) as ConversationMessage[];
}

export function getMessageCount(leadId: number): number {
  const row = getDb()
    .prepare('SELECT COUNT(*) as count FROM conversations WHERE lead_id = ?')
    .get(leadId) as { count: number };
  return row.count;
}

// Returns messages in the format Claude expects: role + content only
export function getConversationForClaude(leadId: number): Array<{ role: 'user' | 'assistant'; content: string }> {
  const messages = getConversation(leadId);
  return messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.message }));
}
