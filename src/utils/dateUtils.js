/**
 * Safely convert a timestamp, Date object, or YYYY-MM-DD string into a Date.
 */
export function parseDateValue(value) {
  if (!value) return null;
  if (typeof value?.toDate === 'function') {
    return value.toDate();
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'string') {
    // Handle YYYY-MM-DD in local time to avoid off-by-one UTC shift
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, m - 1, d, 0, 0, 0, 0);
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function getTodayInputString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysInputString(days = 14) {
  const target = new Date();
  target.setDate(target.getDate() + days);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(value) {
  const date = parseDateValue(value);
  if (!date) return 'N/A';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatLiveClock(date) {
  return {
    dateStr: date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    timeStr: date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }),
  };
}

/**
 * A notice is considered expired if today's date (at 00:00) is strictly after its expiryDate.
 */
export function isNoticeExpired(expiryDate) {
  const exp = parseDateValue(expiryDate);
  if (!exp) return false;
  const endOfExpiryDay = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate(), 23, 59, 59, 999);
  return new Date() > endOfExpiryDay;
}

/**
 * A notice is active for students if publishedDate <= today (end of today) and not expired.
 */
export function isNoticeScheduledFuture(publishedDate) {
  const pub = parseDateValue(publishedDate);
  if (!pub) return false;
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return pub > endOfToday;
}

/**
 * Returns true if the notice was published within the last 48 hours.
 */
export function isRecentNotice(publishedDate, createdAt) {
  const reference = parseDateValue(createdAt) || parseDateValue(publishedDate);
  if (!reference) return false;
  const diffMs = Date.now() - reference.getTime();
  return diffMs >= -86400000 && diffMs <= 48 * 60 * 60 * 1000;
}

export function toInputDateString(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = parseDateValue(value);
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
