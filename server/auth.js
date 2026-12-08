import jwt from 'jsonwebtoken';
import { JWT_SECRET, TOKEN_TTL } from './config.js';
import { get, toUser } from './db.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function signToken(user) {
  return jwt.sign({ sub: user.uid }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

// Attaches req.user when a valid Bearer token is present; never rejects for bad tokens.
export async function readUser(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  req.user = null;
  if (!token) return next();

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return next();
  }
  try {
    req.user = toUser(await get('SELECT * FROM users WHERE id = ?', [payload.sub]));
    next();
  } catch (err) {
    next(err);
  }
}

export function requireUser(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Please log in to continue.'));
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) return next(new HttpError(401, 'Please log in to continue.'));
  if (req.user.role !== 'admin') {
    return next(new HttpError(403, 'Administrator privileges are required for this action.'));
  }
  next();
}
