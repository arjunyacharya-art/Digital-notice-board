import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { HttpError, requireAdmin } from '../auth.js';
import { db, toNotice } from '../db.js';
import { parseNoticeInput } from '../validate.js';
import { deleteUploadedFile } from './uploads.js';

const router = Router();

const listAll = db.prepare('SELECT * FROM notices');
const listActive = db.prepare("SELECT * FROM notices WHERE status = 'Active'");
const findById = db.prepare('SELECT * FROM notices WHERE id = ?');
const insertNotice = db.prepare(`
  INSERT INTO notices (
    id, title, description, category, priority, published_date, expiry_date, status,
    attachment_url, attachment_name, attachment_type, created_by, created_by_uid, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const updateNotice = db.prepare(`
  UPDATE notices SET
    title = ?, description = ?, category = ?, priority = ?, published_date = ?, expiry_date = ?,
    status = ?, attachment_url = ?, attachment_name = ?, attachment_type = ?, updated_at = ?
  WHERE id = ?
`);
const setStatus = db.prepare('UPDATE notices SET status = ?, updated_at = ? WHERE id = ?');
const deleteById = db.prepare('DELETE FROM notices WHERE id = ?');
const countByAttachment = db.prepare('SELECT COUNT(*) AS n FROM notices WHERE attachment_url = ?');

function getNoticeOr404(id) {
  const row = findById.get(id);
  if (!row) throw new HttpError(404, 'Notice not found. It may have been deleted.');
  return row;
}

// Everyone sees Active notices; admins can ask for all of them with ?all=1.
router.get('/notices', (req, res) => {
  const wantAll = req.query.all === '1' || req.query.all === 'true';
  if (wantAll && req.user?.role !== 'admin') {
    throw new HttpError(403, 'Administrator privileges are required to list all notices.');
  }
  const rows = wantAll ? listAll.all() : listActive.all();
  res.json({ notices: rows.map(toNotice) });
});

router.post('/notices', requireAdmin, (req, res) => {
  const n = parseNoticeInput(req.body);
  const id = randomUUID();
  const now = new Date().toISOString();
  insertNotice.run(
    id, n.title, n.description, n.category, n.priority, n.publishedDate, n.expiryDate, n.status,
    n.attachmentURL, n.attachmentName, n.attachmentType,
    req.user.fullName || req.user.email, req.user.uid, now, now
  );
  res.status(201).json({ notice: toNotice(findById.get(id)) });
});

router.put('/notices/:id', requireAdmin, (req, res) => {
  const existing = getNoticeOr404(req.params.id);
  const n = parseNoticeInput(req.body);
  updateNotice.run(
    n.title, n.description, n.category, n.priority, n.publishedDate, n.expiryDate, n.status,
    n.attachmentURL, n.attachmentName, n.attachmentType, new Date().toISOString(), existing.id
  );
  if (existing.attachment_url && existing.attachment_url !== n.attachmentURL) {
    removeAttachmentIfUnused(existing.attachment_url);
  }
  res.json({ notice: toNotice(findById.get(existing.id)) });
});

router.patch('/notices/:id/status', requireAdmin, (req, res) => {
  const existing = getNoticeOr404(req.params.id);
  const status = req.body?.status;
  if (status !== 'Active' && status !== 'Expired') {
    throw new HttpError(400, 'Status must be Active or Expired.');
  }
  setStatus.run(status, new Date().toISOString(), existing.id);
  res.json({ notice: toNotice(findById.get(existing.id)) });
});

router.delete('/notices/:id', requireAdmin, (req, res) => {
  const existing = getNoticeOr404(req.params.id);
  deleteById.run(existing.id);
  if (existing.attachment_url) removeAttachmentIfUnused(existing.attachment_url);
  res.status(204).end();
});

function removeAttachmentIfUnused(url) {
  if (countByAttachment.get(url).n === 0) deleteUploadedFile(url);
}

export default router;
