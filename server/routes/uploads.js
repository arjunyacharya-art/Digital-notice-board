// Notice attachments. Two storage modes:
//  - Vercel Blob (when BLOB_READ_WRITE_TOKEN is set): the browser uploads straight to Blob
//    after this server approves it, so files are not limited by Vercel's 4.5 MB request size.
//  - Local disk (development / self-hosting): files are posted here and saved in server/uploads/.

import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs';
import path from 'node:path';
import { del } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';
import { Router } from 'express';
import multer from 'multer';
import { HttpError, requireAdmin } from '../auth.js';
import { UPLOADS_DIR, USE_BLOB_STORAGE } from '../config.js';
import { get } from '../db.js';

const MAX_BYTES = 10 * 1024 * 1024;
const CONTENT_TYPES = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
const UNSUPPORTED = 'Unsupported file type. Upload PDF, PNG, JPG, WEBP, GIF, DOC, or DOCX.';

function localPathFromUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return null;
  const name = path.basename(url.slice('/uploads/'.length));
  if (!name || name.startsWith('.')) return null;
  return path.join(UPLOADS_DIR, name);
}

function isBlobUrl(url) {
  try {
    return new URL(url).hostname.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

/** Deletes an uploaded attachment unless a saved notice still uses it. External links are ignored. */
export async function deleteAttachmentIfUnused(url) {
  const local = localPathFromUrl(url);
  const blob = USE_BLOB_STORAGE && isBlobUrl(url);
  if (!local && !blob) return;

  const inUse = await get('SELECT 1 FROM notices WHERE attachment_url = ? LIMIT 1', [url]);
  if (inUse) return;

  if (local) unlink(local, () => {});
  if (blob) {
    try {
      await del(url);
    } catch (err) {
      console.error('Could not delete blob:', err.message);
    }
  }
}

// Only set up disk storage in local mode: multer creates the folder immediately,
// and Vercel's file system is read-only.
const upload = USE_BLOB_STORAGE ? null : multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}_${randomUUID().slice(0, 8)}${ext}`);
    },
  }),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    if (!CONTENT_TYPES[ext]) return cb(new HttpError(400, UNSUPPORTED));
    cb(null, true);
  },
});

const router = Router();

// Tells the browser which upload method to use.
router.get('/uploads/config', (_req, res) => {
  res.json({ storage: USE_BLOB_STORAGE ? 'blob' : 'local', maxBytes: MAX_BYTES });
});

// Local mode: receive the file and save it to disk.
router.post('/uploads', requireAdmin, (req, res, next) => {
  if (USE_BLOB_STORAGE) return next(new HttpError(400, 'Uploads go directly to Vercel Blob.'));
  upload.single('file')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, 'File size exceeds the 10 MB limit.'));
    if (err) return next(err);
    if (!req.file) return next(new HttpError(400, 'No file was uploaded.'));
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      name: req.file.originalname,
      type: req.file.mimetype || '',
    });
  });
});

// Blob mode: approve an admin's upload and hand the browser a short-lived upload token.
router.post('/uploads/blob', requireAdmin, async (req, res) => {
  if (!USE_BLOB_STORAGE) throw new HttpError(400, 'Vercel Blob is not configured.');
  const result = await handleUpload({
    request: req,
    body: req.body,
    onBeforeGenerateToken: async (pathname) => {
      const ext = path.extname(pathname).slice(1).toLowerCase();
      if (!CONTENT_TYPES[ext]) throw new HttpError(400, UNSUPPORTED);
      return {
        allowedContentTypes: [CONTENT_TYPES[ext]],
        maximumSizeInBytes: MAX_BYTES,
        addRandomSuffix: true,
      };
    },
  });
  res.json(result);
});

// Removes an upload that no saved notice uses (e.g. one discarded in the notice form).
router.delete('/uploads', requireAdmin, async (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url : '';
  if (url) await deleteAttachmentIfUnused(url);
  res.status(204).end();
});

export default router;
