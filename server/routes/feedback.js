import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { HttpError, requireAdmin } from '../auth.js';
import { db, toFeedback } from '../db.js';
import { EMAIL_RE, str } from '../validate.js';

const router = Router();

const insertFeedback = db.prepare(`
  INSERT INTO feedback (id, name, email, department, subject, message, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const listFeedback = db.prepare('SELECT * FROM feedback ORDER BY created_at DESC');
const deleteFeedback = db.prepare('DELETE FROM feedback WHERE id = ?');

router.post('/feedback', (req, res) => {
  const name = str(req.body?.name, 120);
  const email = str(req.body?.email, 254);
  const department = str(req.body?.department, 120) || 'General';
  const subject = str(req.body?.subject, 200);
  const message = str(req.body?.message, 5000);

  if (name.length < 2) throw new HttpError(400, 'Please enter your full name.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (subject.length < 3) throw new HttpError(400, 'Please enter a subject.');
  if (message.length < 5) throw new HttpError(400, 'Message must be at least 5 characters.');

  const id = randomUUID();
  insertFeedback.run(id, name, email, department, subject, message, new Date().toISOString());
  res.status(201).json({ id });
});

router.get('/feedback', requireAdmin, (_req, res) => {
  res.json({ feedback: listFeedback.all().map(toFeedback) });
});

router.delete('/feedback/:id', requireAdmin, (req, res) => {
  deleteFeedback.run(req.params.id);
  res.status(204).end();
});

export default router;
