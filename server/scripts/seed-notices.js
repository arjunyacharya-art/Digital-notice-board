// Usage: npm run seed-notices
// Saves the sample (preview) notices as real notices so admins can edit or delete them.
// Uses the same database as the server: Turso if TURSO_DATABASE_URL is set in .env.
// Notices whose title already exists are skipped, so running it twice is safe.
import { randomUUID } from 'node:crypto';
import { DEMO_NOTICES } from '../../src/data/demoNotices.js';
import { get, ready, run } from '../db.js';
import { parseNoticeInput } from '../validate.js';

await ready();

const admin = await get("SELECT * FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1");
const author = admin?.full_name || 'College Administration';

let added = 0;
for (const demo of DEMO_NOTICES) {
  if (await get('SELECT 1 FROM notices WHERE title = ?', [demo.title])) {
    console.log(`skipped (already exists): ${demo.title}`);
    continue;
  }
  const n = parseNoticeInput(demo);
  const createdAt = demo.createdAt || new Date().toISOString();
  await run(
    `INSERT INTO notices (
      id, title, description, category, priority, published_date, expiry_date, status,
      attachment_url, attachment_name, attachment_type, created_by, created_by_uid, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomUUID(), n.title, n.description, n.category, n.priority, n.publishedDate, n.expiryDate,
      n.status, n.attachmentURL, n.attachmentName, n.attachmentType,
      author, admin?.id || '', createdAt, createdAt,
    ]
  );
  added += 1;
  console.log(`added: ${n.title}`);
}

console.log(`\n${added} notice(s) added.`);
