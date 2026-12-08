// The Express app, shared by local development (server/index.js) and Vercel (api/index.js).
import express from 'express';
import { HttpError, readUser } from './auth.js';
import { UPLOADS_DIR, USE_BLOB_STORAGE } from './config.js';
import { ready } from './db.js';
import authRoutes from './routes/auth.js';
import feedbackRoutes from './routes/feedback.js';
import noticeRoutes from './routes/notices.js';
import uploadRoutes from './routes/uploads.js';

const app = express();
app.disable('x-powered-by');

app.use(express.json({ limit: '1mb' }));

// Make sure the tables exist before the first query.
app.use('/api', async (_req, _res, next) => {
  try {
    await ready();
    next();
  } catch (err) {
    next(err);
  }
});
app.use('/api', readUser);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api', authRoutes, noticeRoutes, feedbackRoutes, uploadRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// Locally stored attachments. nosniff stops browsers treating a file as something else.
if (!USE_BLOB_STORAGE) {
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: false,
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    })
  );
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

export default app;
