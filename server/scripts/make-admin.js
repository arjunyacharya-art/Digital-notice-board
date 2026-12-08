// Usage: npm run make-admin -- someone@college.edu [--revoke]
import { db } from '../db.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const revoke = process.argv.includes('--revoke');

if (!email) {
  console.error('Usage: npm run make-admin -- <email> [--revoke]');
  process.exit(1);
}

const result = db
  .prepare('UPDATE users SET role = ? WHERE email = ?')
  .run(revoke ? 'user' : 'admin', email);

if (result.changes === 0) {
  console.error(`No account found for ${email}. Register it on the website first.`);
  process.exit(1);
}

console.log(revoke ? `${email} is now a normal user.` : `${email} is now an administrator.`);
