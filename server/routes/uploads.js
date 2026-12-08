import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { HttpError, requireAdmin } from '../auth.js';
import { UPLOADS_DIR } from '../config.js';
import { db } from '../db.js';

const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'doc', 'docx'];
const MAX_BYTES = 10 * 1024 * 1024;

const upload = multer({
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
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      cb(new HttpError(400, 'Unsupported file type. Upload PDF, PNG, JPG, WEBP, GIF, DOC, or DOCX.'));
      return;
    }
    cb(null, true);
  },
});

// Resolves a "/uploads/<file>" URL to a path inside UPLOADS_DIR, or null.
function uploadPathFromUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return null;
  const name = path.basename(url.slice('/uploads/'.length));
  if (!name || name.startsWith('.')) return null;
  return path.join(UPLOADS_DIR, name);
}

export function deleteUploadedFile(url) {
  const filePath = uploadPathFromUrl(url);
  if (filePath) unlink(filePath, () => {});
}

const countByAttachment = db.prepare('SELECT COUNT(*) AS n FROM notices WHERE attachment_url = ?');

const router = Router();

router.post('/uploads', requireAdmin, (req, res, next) => {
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

// Removes an uploaded file that no saved notice uses (e.g. an upload discarded in the form).
router.delete('/uploads', requireAdmin, (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url : '';
  if (uploadPathFromUrl(url) && countByAttachment.get(url).n === 0) deleteUploadedFile(url);
  res.status(204).end();
});

export default router;
