import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(SERVER_DIR, '..');
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(SERVER_DIR, 'data'));
export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || path.join(SERVER_DIR, 'uploads'));
export const DIST_DIR = path.join(ROOT_DIR, 'dist');
export const PORT = Number(process.env.PORT) || 4000;
export const TOKEN_TTL = process.env.JWT_EXPIRES_IN || '7d';
export const DEFAULT_DEPARTMENT = 'Computer Science & Engineering (CSE)';

mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(UPLOADS_DIR, { recursive: true });

// Use JWT_SECRET from the environment if set; otherwise generate one once and
// keep it in the data folder so logins survive server restarts.
function loadJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const secretFile = path.join(DATA_DIR, '.jwt-secret');
  if (existsSync(secretFile)) return readFileSync(secretFile, 'utf8').trim();
  const secret = randomBytes(48).toString('hex');
  writeFileSync(secretFile, secret, { mode: 0o600 });
  return secret;
}

export const JWT_SECRET = loadJwtSecret();
