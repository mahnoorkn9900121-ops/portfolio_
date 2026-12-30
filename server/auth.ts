import crypto from 'node:crypto';
import type { NextFunction, Request, Response, Router } from 'express';
import express from 'express';
import type { AdminRole, AdminUser, LoginAuditEntry } from '../src/types/admin.ts';
import { db, getSiteSettings } from './db.ts';

const SESSION_COOKIE_NAME = 'mk_admin_session';
const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours max lifetime

// Ephemeral in-memory HMAC pepper fallback if ADMIN_SESSION_SECRET env is absent
const SESSION_PEPPER =
  process.env.ADMIN_SESSION_SECRET?.trim() ||
  crypto.randomBytes(32).toString('hex');

export interface AuthenticatedRequest extends Request {
  adminUser?: AdminUser;
  sessionId?: string;
  csrfToken?: string;
}

// Sliding window rate limiter store
interface RateBucket {
  timestamps: number[];
}
const rateLimitMap = new Map<string, RateBucket>();

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const entry = rateLimitMap.get(bucketKey) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitMap.set(bucketKey, entry);
    return { allowed: false, retryAfterSeconds };
  }

  entry.timestamps.push(now);
  rateLimitMap.set(bucketKey, entry);
  return { allowed: true, retryAfterSeconds: 0 };
}

// Periodic cleanup for rate limit buckets
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [key, bucket] of rateLimitMap.entries()) {
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
    if (bucket.timestamps.length === 0) {
      rateLimitMap.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { hash: derived, salt: usedSalt };
}

export function verifyPassword(password: string, expectedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function validateStrongPassword(password: string): string | null {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Password must be at least 10 characters long.';
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

export function validateEmail(email: string): boolean {
  return (
    typeof email === 'string' &&
    email.length >= 5 &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function hashToken(rawToken: string): string {
  return crypto
    .createHmac('sha256', SESSION_PEPPER)
    .update(rawToken)
    .digest('hex');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return false;
}

function setSessionCookie(res: Response, req: Request, token: string): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${Math.floor(MAX_SESSION_AGE_MS / 1000)}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response, req: Request): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function getClientIp(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

function recordLoginAudit(
  email: string,
  success: boolean,
  reason: string | null,
  req: Request
): void {
  const country =
    (req.headers['cf-ipcountry'] as string) ||
    (req.headers['x-appengine-country'] as string) ||
    (req.headers['x-vercel-ip-country'] as string) ||
    'Unknown';
  const ua = String(req.headers['user-agent'] || '').slice(0, 240);
  db.prepare(
    'INSERT INTO login_audit (id, email, success, reason, user_agent, country, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    crypto.randomUUID(),
    email.toLowerCase(),
    success ? 1 : 0,
    reason,
    ua,
    country,
    new Date().toISOString()
  );
}

function toAdminUser(row: Record<string, unknown>): AdminUser {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role === 'super_admin' ? 'super_admin' : 'editor',
    active: Number(row.active) === 1,
    createdAt: String(row.created_at),
    lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
  };
}

export function resolveAdminSession(
  req: Request
): { user: AdminUser; sessionId: string; csrfToken: string } | null {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.id AS session_id, s.csrf_token, s.last_active_at, s.expires_at,
              a.id, a.email, a.name, a.role, a.active, a.created_at, a.last_login_at
       FROM admin_sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as Record<string, unknown> | undefined;

  if (!row) return null;

  const now = Date.now();
  const expiresAt = new Date(String(row.expires_at)).getTime();
  const lastActive = new Date(String(row.last_active_at)).getTime();
  const settings = getSiteSettings();
  const inactivityMs = Math.max(5, settings.inactivityTimeoutMinutes || 30) * 60 * 1000;

  if (
    Number.isNaN(expiresAt) ||
    Number.isNaN(lastActive) ||
    now > expiresAt ||
    now - lastActive > inactivityMs ||
    Number(row.active) !== 1
  ) {
    db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(String(row.session_id));
    return null;
  }

  db.prepare('UPDATE admin_sessions SET last_active_at = ? WHERE id = ?').run(
    new Date(now).toISOString(),
    String(row.session_id)
  );

  return {
    user: toAdminUser(row),
    sessionId: String(row.session_id),
    csrfToken: String(row.csrf_token),
  };
}

function verifyOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser clients or same-origin requests omitting Origin
  try {
    const parsedOrigin = new URL(origin);
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    const hostHeader = rawHost.split(',')[0]?.trim() || '';
    return parsedOrigin.host === hostHeader;
  } catch {
    return false;
  }
}

export function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const resolved = resolveAdminSession(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  if (mutatingMethods.has(req.method.toUpperCase())) {
    if (!verifyOrigin(req)) {
      res.status(403).json({ error: 'Cross-origin request rejected.' });
      return;
    }
    const headerCsrf = String(req.headers['x-csrf-token'] || '');
    const expectedBuf = Buffer.from(resolved.csrfToken);
    const suppliedBuf = Buffer.from(headerCsrf);
    if (
      !headerCsrf ||
      expectedBuf.length !== suppliedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, suppliedBuf)
    ) {
      res.status(403).json({ error: 'Invalid or missing CSRF token.' });
      return;
    }
  }

  req.adminUser = resolved.user;
  req.sessionId = resolved.sessionId;
  req.csrfToken = resolved.csrfToken;
  next();
}

export function requireRole(allowedRoles: AdminRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.adminUser.role)) {
      res.status(403).json({
        error: 'Insufficient permissions for this action. Super Admin role required.',
      });
      return;
    }
    next();
  };
}

function createSessionForAdmin(adminId: string, req: Request, res: Response): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + MAX_SESSION_AGE_MS);
  const sessionId = crypto.randomUUID();
  const ua = String(req.headers['user-agent'] || '').slice(0, 240);

  // Prune expired sessions opportunistically
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now.toISOString());

  db.prepare(
    'INSERT INTO admin_sessions (id, admin_id, token_hash, csrf_token, user_agent, created_at, last_active_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    sessionId,
    adminId,
    hashToken(rawToken),
    csrfToken,
    ua,
    now.toISOString(),
    now.toISOString(),
    expiresAt.toISOString()
  );

  db.prepare('UPDATE admins SET last_login_at = ? WHERE id = ?').run(
    now.toISOString(),
    adminId
  );

  setSessionCookie(res, req, rawToken);
  return csrfToken;
}

export function createAdminAuthRouter(): Router {
  const router = express.Router();

  router.get('/status', (req: Request, res: Response) => {
    const adminCount = (
      db.prepare('SELECT COUNT(*) AS count FROM admins').get() as { count: number }
    ).count;
    const settings = getSiteSettings();
    const resolved = resolveAdminSession(req);

    res.json({
      hasAdmins: adminCount > 0,
      authenticated: Boolean(resolved),
      user: resolved?.user ?? null,
      csrfToken: resolved?.csrfToken ?? null,
      inactivityTimeoutMinutes: settings.inactivityTimeoutMinutes,
    });
  });

  // First-run one-time atomic super_admin setup (only permitted when 0 admins exist)
  router.post('/setup', (req: Request, res: Response) => {
    if (!verifyOrigin(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    const clientIp = getClientIp(req);
    const limit = checkRateLimit(`setup:${clientIp}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Too many setup attempts. Retry in ${limit.retryAfterSeconds}s.`,
      });
      return;
    }

    const { email, name, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanName = typeof name === 'string' ? name.trim() : '';

    if (!validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Admin name must be between 2 and 80 characters.' });
      return;
    }
    const pwErr = validateStrongPassword(password);
    if (pwErr) {
      res.status(400).json({ error: pwErr });
      return;
    }

    const adminId = crypto.randomUUID();
    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();

    try {
      db.exec('BEGIN IMMEDIATE');
      const count = (
        db.prepare('SELECT COUNT(*) AS count FROM admins').get() as { count: number }
      ).count;
      if (count > 0) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error: 'An administrator account already exists. Please sign in instead.',
        });
        return;
      }

      db.prepare(
        'INSERT INTO admins (id, email, name, role, password_hash, password_salt, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
      ).run(adminId, cleanEmail, cleanName, 'super_admin', hash, salt, now);
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: 'Failed to complete initial admin setup.' });
      return;
    }

    recordLoginAudit(cleanEmail, true, 'Initial super admin account created', req);
    const csrfToken = createSessionForAdmin(adminId, req, res);
    const createdRow = db
      .prepare('SELECT id, email, name, role, active, created_at, last_login_at FROM admins WHERE id = ?')
      .get(adminId) as Record<string, unknown>;

    res.status(201).json({
      user: toAdminUser(createdRow),
      csrfToken,
      inactivityTimeoutMinutes: getSiteSettings().inactivityTimeoutMinutes,
    });
  });

  router.post('/login', (req: Request, res: Response) => {
    if (!verifyOrigin(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    const clientIp = getClientIp(req);
    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    const ipLimit = checkRateLimit(`login-ip:${clientIp}`, 12, 15 * 60 * 1000);
    const emailLimit = checkRateLimit(`login-email:${cleanEmail || 'anon'}`, 8, 15 * 60 * 1000);
    if (!ipLimit.allowed || !emailLimit.allowed) {
      const retry = Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds);
      recordLoginAudit(cleanEmail || 'unknown', false, 'Rate limit exceeded', req);
      res.status(429).json({
        error: `Too many failed login attempts. Please wait ${retry} seconds before retrying.`,
      });
      return;
    }

    if (!validateEmail(cleanEmail) || typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM admins WHERE email = ?')
      .get(cleanEmail) as Record<string, unknown> | undefined;

    if (!row || Number(row.active) !== 1) {
      recordLoginAudit(
        cleanEmail,
        false,
        row ? 'Account disabled' : 'Invalid credentials',
        req
      );
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = verifyPassword(
      password,
      String(row.password_hash),
      String(row.password_salt)
    );
    if (!valid) {
      recordLoginAudit(cleanEmail, false, 'Incorrect password', req);
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    recordLoginAudit(cleanEmail, true, 'Authenticated', req);
    const csrfToken = createSessionForAdmin(String(row.id), req, res);
    const updatedRow = db
      .prepare('SELECT id, email, name, role, active, created_at, last_login_at FROM admins WHERE id = ?')
      .get(String(row.id)) as Record<string, unknown>;

    res.json({
      user: toAdminUser(updatedRow),
      csrfToken,
      inactivityTimeoutMinutes: getSiteSettings().inactivityTimeoutMinutes,
    });
  });

  router.post('/logout', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.sessionId) {
      db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(req.sessionId);
    }
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  router.put('/profile', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const { name, email } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }
    if (!validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const duplicate = db
      .prepare('SELECT id FROM admins WHERE email = ? AND id != ?')
      .get(cleanEmail, req.adminUser!.id);
    if (duplicate) {
      res.status(409).json({ error: 'Another admin account already uses this email.' });
      return;
    }

    db.prepare('UPDATE admins SET name = ?, email = ? WHERE id = ?').run(
      cleanName,
      cleanEmail,
      req.adminUser!.id
    );

    const updated = db
      .prepare('SELECT id, email, name, role, active, created_at, last_login_at FROM admins WHERE id = ?')
      .get(req.adminUser!.id) as Record<string, unknown>;
    res.json({ user: toAdminUser(updated) });
  });

  router.put('/password', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || !currentPassword) {
      res.status(400).json({ error: 'Current password is required.' });
      return;
    }
    const pwErr = validateStrongPassword(newPassword);
    if (pwErr) {
      res.status(400).json({ error: pwErr });
      return;
    }

    const row = db
      .prepare('SELECT password_hash, password_salt FROM admins WHERE id = ?')
      .get(req.adminUser!.id) as { password_hash: string; password_salt: string } | undefined;
    if (!row || !verifyPassword(currentPassword, row.password_hash, row.password_salt)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const { hash, salt } = hashPassword(newPassword);
    db.prepare('UPDATE admins SET password_hash = ?, password_salt = ? WHERE id = ?').run(
      hash,
      salt,
      req.adminUser!.id
    );

    // Revoke other active sessions for this user for safety
    if (req.sessionId) {
      db.prepare('DELETE FROM admin_sessions WHERE admin_id = ? AND id != ?').run(
        req.adminUser!.id,
        req.sessionId
      );
    }

    res.json({ ok: true });
  });

  // Super Admin: List & manage admin users
  router.get(
    '/users',
    requireAdminAuth,
    requireRole(['super_admin']),
    (_req: AuthenticatedRequest, res: Response) => {
      const rows = db
        .prepare(
          'SELECT id, email, name, role, active, created_at, last_login_at FROM admins ORDER BY created_at ASC'
        )
        .all() as Array<Record<string, unknown>>;
      res.json({ users: rows.map(toAdminUser) });
    }
  );

  router.post(
    '/users',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const { email, name, role, password } = req.body ?? {};
      const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const cleanName = typeof name === 'string' ? name.trim() : '';
      const validRole: AdminRole = role === 'super_admin' ? 'super_admin' : 'editor';

      if (!validateEmail(cleanEmail)) {
        res.status(400).json({ error: 'Valid email is required.' });
        return;
      }
      if (cleanName.length < 2 || cleanName.length > 80) {
        res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
        return;
      }
      const pwErr = validateStrongPassword(password);
      if (pwErr) {
        res.status(400).json({ error: pwErr });
        return;
      }

      const exists = db.prepare('SELECT id FROM admins WHERE email = ?').get(cleanEmail);
      if (exists) {
        res.status(409).json({ error: 'An admin with this email already exists.' });
        return;
      }

      const id = crypto.randomUUID();
      const { hash, salt } = hashPassword(password);
      const now = new Date().toISOString();
      db.prepare(
        'INSERT INTO admins (id, email, name, role, password_hash, password_salt, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
      ).run(id, cleanEmail, cleanName, validRole, hash, salt, now);

      const created = db
        .prepare('SELECT id, email, name, role, active, created_at, last_login_at FROM admins WHERE id = ?')
        .get(id) as Record<string, unknown>;
      res.status(201).json({ user: toAdminUser(created) });
    }
  );

  router.patch(
    '/users/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = String(req.params.id);
      const { role, active } = req.body ?? {};

      const existing = db
        .prepare('SELECT * FROM admins WHERE id = ?')
        .get(targetId) as Record<string, unknown> | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Admin user not found.' });
        return;
      }

      if (targetId === req.adminUser!.id && active === false) {
        res.status(400).json({ error: 'You cannot deactivate your own account.' });
        return;
      }
      if (targetId === req.adminUser!.id && role && role !== 'super_admin') {
        res.status(400).json({ error: 'You cannot demote your own Super Admin role.' });
        return;
      }

      const nextRole: AdminRole =
        role === 'super_admin' || role === 'editor'
          ? role
          : existing.role === 'super_admin'
          ? 'super_admin'
          : 'editor';
      const nextActive = typeof active === 'boolean' ? (active ? 1 : 0) : Number(existing.active);

      db.prepare('UPDATE admins SET role = ?, active = ? WHERE id = ?').run(
        nextRole,
        nextActive,
        targetId
      );

      if (nextActive === 0) {
        db.prepare('DELETE FROM admin_sessions WHERE admin_id = ?').run(targetId);
      }

      const updated = db
        .prepare('SELECT id, email, name, role, active, created_at, last_login_at FROM admins WHERE id = ?')
        .get(targetId) as Record<string, unknown>;
      res.json({ user: toAdminUser(updated) });
    }
  );

  router.delete(
    '/users/:id',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = String(req.params.id);
      if (targetId === req.adminUser!.id) {
        res.status(400).json({ error: 'You cannot delete your own account.' });
        return;
      }
      const result = db.prepare('DELETE FROM admins WHERE id = ?').run(targetId);
      if (result.changes === 0) {
        res.status(404).json({ error: 'Admin user not found.' });
        return;
      }
      res.json({ ok: true });
    }
  );

  router.get(
    '/audit',
    requireAdminAuth,
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 80));
      const rows = db
        .prepare('SELECT * FROM login_audit ORDER BY created_at DESC LIMIT ?')
        .all(limit) as Array<Record<string, unknown>>;
      const entries: LoginAuditEntry[] = rows.map((row) => ({
        id: String(row.id),
        email: String(row.email),
        success: Number(row.success) === 1,
        reason: row.reason ? String(row.reason) : null,
        userAgent: String(row.user_agent ?? ''),
        country: String(row.country ?? 'Unknown'),
        createdAt: String(row.created_at),
      }));
      res.json({ entries });
    }
  );

  return router;
}
