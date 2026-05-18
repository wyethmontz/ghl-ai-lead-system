import { getDb, type LeadStatus } from './schema';

export interface Lead {
  id: number;
  ghl_contact_id: string;
  name: string;
  phone: string;
  email: string;
  niche: string;
  status: LeadStatus;
  score: number;
  score_label: string;
  disqualify_reason: string | null;
  address: string | null;
  issue_summary: string | null;
  insurance_claim: number;
  is_homeowner: number;
  roof_age: string | null;
  preferred_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLeadInput {
  ghl_contact_id: string;
  name: string;
  phone: string;
  email: string;
  niche?: string;
}

export interface UpdateLeadInput {
  name?: string;
  phone?: string;
  email?: string;
  status?: LeadStatus;
  score?: number;
  score_label?: string;
  disqualify_reason?: string | null;
  address?: string | null;
  issue_summary?: string | null;
  insurance_claim?: number;
  is_homeowner?: number;
  roof_age?: string | null;
  preferred_time?: string | null;
}

export function createLead(input: CreateLeadInput): Lead {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO leads (ghl_contact_id, name, phone, email, niche)
    VALUES (@ghl_contact_id, @name, @phone, @email, @niche)
    ON CONFLICT(ghl_contact_id) DO UPDATE SET
      name = excluded.name,
      phone = excluded.phone,
      email = excluded.email,
      updated_at = datetime('now')
    RETURNING *
  `);
  return stmt.get({ ...input, niche: input.niche ?? 'roofing' }) as Lead;
}

export function getLeadById(id: number): Lead | undefined {
  return getDb().prepare('SELECT * FROM leads WHERE id = ?').get(id) as Lead | undefined;
}

export function getLeadByGhlId(ghlContactId: string): Lead | undefined {
  return getDb().prepare('SELECT * FROM leads WHERE ghl_contact_id = ?').get(ghlContactId) as Lead | undefined;
}

export function getLeadByPhone(phone: string): Lead | undefined {
  const normalized = phone.replace(/\D/g, '');
  return getDb()
    .prepare(`SELECT * FROM leads WHERE replace(replace(replace(replace(phone, '-', ''), ' ', ''), '(', ''), ')', '') = ?`)
    .get(normalized) as Lead | undefined;
}

export function updateLead(id: number, input: UpdateLeadInput): Lead {
  const db = getDb();
  const fields = Object.keys(input)
    .map((k) => `${k} = @${k}`)
    .join(', ');
  const stmt = db.prepare(`
    UPDATE leads SET ${fields}, updated_at = datetime('now')
    WHERE id = @id
    RETURNING *
  `);
  return stmt.get({ id, ...input }) as Lead;
}

export function getAllLeads(): Lead[] {
  return getDb().prepare('SELECT * FROM leads ORDER BY created_at DESC').all() as Lead[];
}

export function getLeadsByStatus(status: LeadStatus): Lead[] {
  return getDb().prepare('SELECT * FROM leads WHERE status = ? ORDER BY created_at DESC').all(status) as Lead[];
}

export interface DailyStats {
  total: number;
  qualified: number;
  booked: number;
  cold: number;
  avg_score: number;
}

export function getDailyStats(): DailyStats {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];
  const row = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status IN ('hot', 'warm', 'booked') THEN 1 ELSE 0 END) as qualified,
      SUM(CASE WHEN status = 'booked' THEN 1 ELSE 0 END) as booked,
      SUM(CASE WHEN status IN ('cold', 'disqualified') THEN 1 ELSE 0 END) as cold,
      ROUND(AVG(score), 1) as avg_score
    FROM leads
    WHERE date(created_at) = ?
  `).get(today) as DailyStats;
  return row;
}
