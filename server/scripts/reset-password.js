// Usage: npm run reset-password -- someone@college.edu NewPassword123
// Uses the same database as the server: Turso if TURSO_DATABASE_URL is set in .env.
import bcrypt from 'bcryptjs';
import { ready, run } from '../db.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const password = process.argv[3] || '';

if (!email || password.length < 6) {
  console.error('Usage: npm run reset-password -- <email> <new-password (min 6 chars)>');
  process.exit(1);
}

await ready();
const changed = await run(
  'UPDATE users SET password_hash = ?, reset_requested_at = NULL WHERE email = ?',
  [bcrypt.hashSync(password, 10), email]
);

if (changed === 0) {
  console.error(`No account found for ${email}.`);
  process.exit(1);
}

console.log(`Password updated for ${email}.`);
