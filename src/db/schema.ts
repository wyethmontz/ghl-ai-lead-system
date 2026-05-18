import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { config } from '../config';

export type LeadStatus = 'new' | 'qualifying' | 'hot' | 'warm' | 'cold' | 'booked' | 'disqualified';
export type ConversationRole = 'user' | 'assistant' | 'system';

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return db;
}

export function initDb(): Database.Database {
  const dbDir = path.dirname(config.db.path);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  db = new Database(config.db.path);

  // WAL mode for better concurrent read performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      ghl_contact_id  TEXT    UNIQUE NOT NULL,
      name            TEXT    NOT NULL DEFAULT '',
      phone           TEXT    NOT NULL DEFAULT '',
      email           TEXT    NOT NULL DEFAULT '',
      niche           TEXT    NOT NULL DEFAULT 'roofing',
      status          TEXT    NOT NULL DEFAULT 'new',
      score           INTEGER NOT NULL DEFAULT 0,
      score_label     TEXT    NOT NULL DEFAULT 'unscored',
      disqualify_reason TEXT  DEFAULT NULL,
      address         TEXT    DEFAULT NULL,
      issue_summary   TEXT    DEFAULT NULL,
      insurance_claim INTEGER NOT NULL DEFAULT 0,
      is_homeowner    INTEGER NOT NULL DEFAULT 0,
      roof_age        TEXT    DEFAULT NULL,
      preferred_time  TEXT    DEFAULT NULL,
      created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id    INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      role       TEXT    NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      message    TEXT    NOT NULL,
      timestamp  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id                   INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id              INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      appointment_time     TEXT    NOT NULL,
      calendar_id          TEXT    NOT NULL,
      ghl_appointment_id   TEXT    UNIQUE,
      confirmed            INTEGER NOT NULL DEFAULT 0,
      created_at           TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_leads_ghl_contact_id ON leads(ghl_contact_id);
    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone);
    CREATE INDEX IF NOT EXISTS idx_conversations_lead_id ON conversations(lead_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_lead_id ON bookings(lead_id);
  `);

  return db;
}
