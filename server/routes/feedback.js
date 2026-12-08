import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { HttpError, requireAdmin } from '../auth.js';
import { all, run, toFeedback } from '../db.js';
import { EMAIL_RE, str } from '../validate.js';

const router = Router();

router.post('/feedback', async (req, res) => {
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
  await run(
    `INSERT INTO feedback (id, name, email, department, subject, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, name, email, department, subject, message, new Date().toISOString()]
  );
  res.status(201).json({ id });
});

router.get('/feedback', requireAdmin, async (_req, res) => {
  const rows = await all('SELECT * FROM feedback ORDER BY created_at DESC');
  res.json({ feedback: rows.map(toFeedback) });
});

router.delete('/feedback/:id', requireAdmin, async (req, res) => {
  await run('DELETE FROM feedback WHERE id = ?', [req.params.id]);
  res.status(204).end();
});

export default router;
