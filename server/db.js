import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './config.js';

mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'notice-board.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    department    TEXT NOT NULL,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notices (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    category        TEXT NOT NULL,
    priority        TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
    published_date  TEXT NOT NULL,
    expiry_date     TEXT NOT NULL,
    status          TEXT NOT NULL CHECK (status IN ('Active', 'Expired')),
    attachment_url  TEXT NOT NULL DEFAULT '',
    attachment_name TEXT NOT NULL DEFAULT '',
    attachment_type TEXT NOT NULL DEFAULT '',
    created_by      TEXT NOT NULL,
    created_by_uid  TEXT NOT NULL DEFAULT '',
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_notices_status ON notices (status);

  CREATE TABLE IF NOT EXISTS feedback (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    department TEXT NOT NULL,
    subject    TEXT NOT NULL,
    message    TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Added after the first release: when the user last asked for a password reset email.
const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userColumns.includes('reset_requested_at')) {
  db.exec('ALTER TABLE users ADD COLUMN reset_requested_at TEXT');
}

export function toUser(row) {
  if (!row) return null;
  return {
    uid: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    department: row.department,
    createdAt: row.created_at,
  };
}

export function toNotice(row) {
  if (!row) return null;
  return {
    id: row.id,
    noticeId: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    publishedDate: row.published_date,
    expiryDate: row.expiry_date,
    status: row.status,
    attachmentURL: row.attachment_url,
    attachmentName: row.attachment_name,
    attachmentType: row.attachment_type,
    createdBy: row.created_by,
    createdByUid: row.created_by_uid,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toFeedback(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    department: row.department,
    subject: row.subject,
    message: row.message,
    createdAt: row.created_at,
  };
}
