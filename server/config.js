import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));

export const IS_VERCEL = Boolean(process.env.VERCEL);
export const ROOT_DIR = path.resolve(SERVER_DIR, '..');
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(SERVER_DIR, 'data'));
export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || path.join(SERVER_DIR, 'uploads'));
export const DIST_DIR = path.join(ROOT_DIR, 'dist');
export const PORT = Number(process.env.PORT) || 4000;
export const TOKEN_TTL = process.env.JWT_EXPIRES_IN || '7d';
export const DEFAULT_DEPARTMENT = 'Computer Science & Engineering (CSE)';

// Database: Turso (libSQL) when TURSO_DATABASE_URL is set, otherwise a local SQLite file.
export const DATABASE_URL =
  process.env.TURSO_DATABASE_URL || `file:${path.join(DATA_DIR, 'notice-board.db')}`;
export const DATABASE_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN || undefined;

// Uploads: Vercel Blob when its token is set, otherwise files on local disk.
export const USE_BLOB_STORAGE = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

if (IS_VERCEL && !process.env.TURSO_DATABASE_URL) {
  throw new Error('TURSO_DATABASE_URL must be set on Vercel (its file system is not persistent).');
}
if (IS_VERCEL && !USE_BLOB_STORAGE) {
  throw new Error('BLOB_READ_WRITE_TOKEN must be set on Vercel: connect a Blob store to the project.');
}

// Use JWT_SECRET from the environment if set; otherwise (local only) generate one
// and keep it in the data folder so logins survive server restarts.
function loadJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (IS_VERCEL) throw new Error('JWT_SECRET must be set on Vercel.');
  mkdirSync(DATA_DIR, { recursive: true });
  const secretFile = path.join(DATA_DIR, '.jwt-secret');
  if (existsSync(secretFile)) return readFileSync(secretFile, 'utf8').trim();
  const secret = randomBytes(48).toString('hex');
  writeFileSync(secretFile, secret, { mode: 0o600 });
  return secret;
}

export const JWT_SECRET = loadJwtSecret();
