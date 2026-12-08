// Usage: npm run reset-password -- someone@college.edu NewPassword123
import bcrypt from 'bcryptjs';
import { db } from '../db.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const password = process.argv[3] || '';

if (!email || password.length < 6) {
  console.error('Usage: npm run reset-password -- <email> <new-password (min 6 chars)>');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
const result = db.prepare('UPDATE users SET password_hash = ?, reset_requested_at = NULL WHERE email = ?').run(hash, email);

if (result.changes === 0) {
  console.error(`No account found for ${email}.`);
  process.exit(1);
}

console.log(`Password updated for ${email}.`);
