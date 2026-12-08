import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { HttpError, readUser } from './auth.js';
import { DIST_DIR, PORT, UPLOADS_DIR } from './config.js';
import authRoutes from './routes/auth.js';
import feedbackRoutes from './routes/feedback.js';
import noticeRoutes from './routes/notices.js';
import uploadRoutes from './routes/uploads.js';

const app = express();
app.disable('x-powered-by');

app.use(express.json({ limit: '1mb' }));
app.use('/api', readUser);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', authRoutes, noticeRoutes, feedbackRoutes, uploadRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// Uploaded attachments. nosniff stops browsers treating a file as something else.
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    fallthrough: false,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
);

// In production, serve the built React app (run `npm run build` first).
if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get(/^(?!\/(api|uploads)\/).*/, (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  // Our own HttpErrors carry messages meant for users; hide details of anything unexpected.
  const expected = err instanceof HttpError || status < 500;
  if (!expected) console.error(err);
  res.status(status).json({
    error: expected ? err.message : 'Something went wrong on the server.',
  });
});

app.listen(PORT, () => {
  console.log(`Notice board API running on http://localhost:${PORT}`);
});
