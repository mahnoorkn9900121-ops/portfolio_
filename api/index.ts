import express, { type NextFunction, type Request, type Response } from 'express';
import { createAdminAuthRouter } from '../server/auth.ts';
import {
  createAdminAnalyticsRouter,
  createPublicAnalyticsRouter,
} from '../server/analytics.ts';
import {
  createAdminCmsRouter,
  createPublicPortfolioRouter,
} from '../server/cms.ts';
import { createPublicChatRouter } from '../server/chat.ts';
import { UPLOADS_DIR } from '../server/db.ts';
import { createAdminReportsRouter } from '../server/reports.ts';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (req.path.startsWith('/api/admin')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }
  next();
});

app.use(express.json({ limit: '3.5mb' }));
app.use(express.text({ type: ['text/plain'], limit: '64kb' }));

app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    fallthrough: false,
    maxAge: '7d',
  })
);

// Public API routes
app.use('/api', createPublicPortfolioRouter());
app.use('/api', createPublicChatRouter());
app.use('/api/analytics', createPublicAnalyticsRouter());

// Admin Authentication & RBAC routes
app.use('/api/admin/auth', createAdminAuthRouter());

// Protected Admin routes
app.use('/api/admin/analytics', createAdminAnalyticsRouter());
app.use('/api/admin', createAdminCmsRouter());
app.use('/api/admin/reports', createAdminReportsRouter());

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const statusErr = err as { status?: number; statusCode?: number; type?: string; message?: string };
  const statusCode =
    statusErr?.type === 'entity.parse.failed'
      ? 400
      : statusErr?.type === 'entity.too.large'
      ? 413
      : statusErr?.statusCode || statusErr?.status || 500;

  if (req.path.startsWith('/api')) {
    const errorMessage =
      statusErr?.type === 'entity.parse.failed'
        ? 'Invalid JSON request body.'
        : statusErr?.type === 'entity.too.large'
        ? 'Request payload exceeds maximum allowed size.'
        : statusCode >= 500
        ? 'Internal server error.'
        : statusErr?.message || 'Bad request.';
    res.status(statusCode).json({ error: errorMessage });
    return;
  }

  if (req.path.startsWith('/uploads')) {
    res.status(statusCode === 404 ? 404 : 400).type('text/plain').send('Asset not found.');
    return;
  }

  res.status(statusCode).type('text/plain').send(statusCode >= 500 ? 'Server error.' : 'Not found.');
});

export default app;
