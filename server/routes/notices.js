import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { HttpError, requireAdmin } from '../auth.js';
import { all, get, run, toNotice } from '../db.js';
import { parseNoticeInput } from '../validate.js';
import { deleteAttachmentIfUnused } from './uploads.js';

const router = Router();

const findById = (id) => get('SELECT * FROM notices WHERE id = ?', [id]);

async function getNoticeOr404(id) {
  const row = await findById(id);
  if (!row) throw new HttpError(404, 'Notice not found. It may have been deleted.');
  return row;
}

// Everyone sees Active notices; admins can ask for all of them with ?all=1.
router.get('/notices', async (req, res) => {
  const wantAll = req.query.all === '1' || req.query.all === 'true';
  if (wantAll && req.user?.role !== 'admin') {
    throw new HttpError(403, 'Administrator privileges are required to list all notices.');
  }
  const rows = wantAll
    ? await all('SELECT * FROM notices')
    : await all("SELECT * FROM notices WHERE status = 'Active'");
  res.json({ notices: rows.map(toNotice) });
});

router.post('/notices', requireAdmin, async (req, res) => {
  const n = parseNoticeInput(req.body);
  const id = randomUUID();
  const now = new Date().toISOString();
  await run(
    `INSERT INTO notices (
      id, title, description, category, priority, published_date, expiry_date, status,
      attachment_url, attachment_name, attachment_type, created_by, created_by_uid, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, n.title, n.description, n.category, n.priority, n.publishedDate, n.expiryDate, n.status,
      n.attachmentURL, n.attachmentName, n.attachmentType,
      req.user.fullName || req.user.email, req.user.uid, now, now,
    ]
  );
  res.status(201).json({ notice: toNotice(await findById(id)) });
});

router.put('/notices/:id', requireAdmin, async (req, res) => {
  const existing = await getNoticeOr404(req.params.id);
  const n = parseNoticeInput(req.body);
  await run(
    `UPDATE notices SET
      title = ?, description = ?, category = ?, priority = ?, published_date = ?, expiry_date = ?,
      status = ?, attachment_url = ?, attachment_name = ?, attachment_type = ?, updated_at = ?
    WHERE id = ?`,
    [
      n.title, n.description, n.category, n.priority, n.publishedDate, n.expiryDate, n.status,
      n.attachmentURL, n.attachmentName, n.attachmentType, new Date().toISOString(), existing.id,
    ]
  );
  if (existing.attachment_url && existing.attachment_url !== n.attachmentURL) {
    await deleteAttachmentIfUnused(existing.attachment_url);
  }
  res.json({ notice: toNotice(await findById(existing.id)) });
});

router.patch('/notices/:id/status', requireAdmin, async (req, res) => {
  const existing = await getNoticeOr404(req.params.id);
  const status = req.body?.status;
  if (status !== 'Active' && status !== 'Expired') {
    throw new HttpError(400, 'Status must be Active or Expired.');
  }
  await run('UPDATE notices SET status = ?, updated_at = ? WHERE id = ?', [
    status,
    new Date().toISOString(),
    existing.id,
  ]);
  res.json({ notice: toNotice(await findById(existing.id)) });
});

router.delete('/notices/:id', requireAdmin, async (req, res) => {
  const existing = await getNoticeOr404(req.params.id);
  await run('DELETE FROM notices WHERE id = ?', [existing.id]);
  if (existing.attachment_url) await deleteAttachmentIfUnused(existing.attachment_url);
  res.status(204).end();
});

export default router;
