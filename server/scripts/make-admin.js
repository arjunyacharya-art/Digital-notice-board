// Usage: npm run make-admin -- someone@college.edu [--revoke]
// Uses the same database as the server: Turso if TURSO_DATABASE_URL is set in .env.
import { ready, run } from '../db.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const revoke = process.argv.includes('--revoke');

if (!email || email.startsWith('--')) {
  console.error('Usage: npm run make-admin -- <email> [--revoke]');
  process.exit(1);
}

await ready();
const changed = await run('UPDATE users SET role = ? WHERE email = ?', [revoke ? 'user' : 'admin', email]);

if (changed === 0) {
  console.error(`No account found for ${email}. Register it on the website first.`);
  process.exit(1);
}

console.log(revoke ? `${email} is now a normal user.` : `${email} is now an administrator.`);
