import { HttpError } from './auth.js';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const NOTICE_CATEGORIES = [
  'College Announcements',
  'Examination Notices',
  'Events and Workshops',
  'Placement Notifications',
  'Department Notices',
  'General Announcements',
  'Holiday Notices',
];
const PRIORITIES = ['High', 'Medium', 'Low'];
const STATUSES = ['Active', 'Expired'];

export function str(value, max = 10000) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function todayString() {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

// Validates a notice body from the admin form and returns clean column values.
export function parseNoticeInput(body = {}) {
  const title = str(body.title, 300);
  const description = str(body.description, 20000);
  const category = str(body.category);
  const priority = str(body.priority);
  const publishedDate = str(body.publishedDate);
  const expiryDate = str(body.expiryDate);
  const attachmentURL = str(body.attachmentURL ?? body.attachmentUrl, 2000);

  if (title.length < 3) throw new HttpError(400, 'Title must be at least 3 characters.');
  if (description.length < 5) throw new HttpError(400, 'Description must be at least 5 characters.');
  if (!NOTICE_CATEGORIES.includes(category)) throw new HttpError(400, 'Please choose a valid category.');
  if (!PRIORITIES.includes(priority)) throw new HttpError(400, 'Priority must be High, Medium, or Low.');
  if (!DATE_RE.test(publishedDate) || !DATE_RE.test(expiryDate)) {
    throw new HttpError(400, 'Dates must be in YYYY-MM-DD format.');
  }
  if (expiryDate < publishedDate) {
    throw new HttpError(400, 'Expiry date cannot be before the published date.');
  }
  if (attachmentURL && !/^(https?:\/\/|\/uploads\/)/i.test(attachmentURL)) {
    throw new HttpError(400, 'Attachment link must start with http:// or https://.');
  }

  let status = STATUSES.includes(body.status) ? body.status : 'Active';
  if (expiryDate < todayString()) status = 'Expired';

  return {
    title,
    description,
    category,
    priority,
    publishedDate,
    expiryDate,
    status,
    attachmentURL,
    attachmentName: str(body.attachmentName, 300),
    attachmentType: str(body.attachmentType, 150),
  };
}
