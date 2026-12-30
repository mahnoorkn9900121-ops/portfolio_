import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createAdminAuthRouter } from './server/auth.ts';
import {
  createAdminAnalyticsRouter,
  createPublicAnalyticsRouter,
} from './server/analytics.ts';
import {
  createAdminCmsRouter,
  createPublicPortfolioRouter,
} from './server/cms.ts';
import { createPublicChatRouter } from './server/chat.ts';
import { UPLOADS_DIR } from './server/db.ts';
import { createAdminReportsRouter } from './server/reports.ts';

const COMPRESSIBLE_CONTENT_TYPE =
  /^(text\/|application\/(javascript|ecmascript|json|xml|xhtml\+xml|wasm|manifest\+json)|image\/svg\+xml)|(\+json|\+xml)/i;

function shouldSkipCompression(req: Request, res: Response): boolean {
  if (req.method === 'HEAD') return true;
  if (req.headers['x-no-compression']) return true;
  if (
    req.path === '/api/chat/stream' ||
    req.path === '/api/admin/analytics/stream' ||
    req.path === '/api/admin/analytics/live' ||
    req.headers.accept === 'text/event-stream'
  ) {
    return true;
  }
  const existingEncoding = res.getHeader('Content-Encoding');
  if (existingEncoding && existingEncoding !== 'identity') return true;
  if (res.statusCode < 200 || res.statusCode === 204 || res.statusCode === 304) return true;
  const contentType = String(res.getHeader('Content-Type') || '');
  if (!contentType || /^text\/event-stream/i.test(contentType)) return true;
  return !COMPRESSIBLE_CONTENT_TYPE.test(contentType);
}

function compressionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const acceptEncoding = String(req.headers['accept-encoding'] || '').toLowerCase();
  const encoding: 'br' | 'gzip' | null = /\bbr\b/.test(acceptEncoding)
    ? 'br'
    : /\bgzip\b/.test(acceptEncoding)
    ? 'gzip'
    : null;

  if (!encoding) {
    next();
    return;
  }

  let decided = false;
  let compressor: zlib.BrotliCompress | zlib.Gzip | null = null;

  const origWriteHead = res.writeHead.bind(res);
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);

  const ensureDecision = (chunkSize?: number) => {
    if (decided) return;
    decided = true;

    const vary = String(res.getHeader('Vary') || '');
    if (!/\baccept-encoding\b/i.test(vary)) {
      res.setHeader('Vary', vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding');
    }

    if (shouldSkipCompression(req, res)) {
      return;
    }

    const declaredLength = Number(res.getHeader('Content-Length'));
    if (Number.isFinite(declaredLength) && declaredLength > 0 && declaredLength < 512) {
      return;
    }
    if (declaredLength === 0 || (chunkSize !== undefined && chunkSize < 256 && !Number.isFinite(declaredLength))) {
      // Small synchronous single-chunk response below threshold
      if (chunkSize !== undefined && chunkSize < 256) return;
    }

    res.removeHeader('Content-Length');
    res.setHeader('Content-Encoding', encoding);

    compressor =
      encoding === 'br'
        ? zlib.createBrotliCompress({
            params: {
              [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
            },
          })
        : zlib.createGzip({ level: 6 });

    compressor.on('data', (compressed: Buffer) => {
      origWrite(compressed);
    });
    compressor.on('end', () => {
      origEnd();
    });
    compressor.on('error', () => {
      if (!res.writableEnded) {
        origEnd();
      }
    });
    res.on('close', () => {
      compressor?.destroy();
    });
  };

  res.writeHead = function patchedWriteHead(
    statusCode: number,
    statusMessageOrHeaders?: string | NodeJS.Dict<number | string | string[]>,
    maybeHeaders?: NodeJS.Dict<number | string | string[]>
  ) {
    const headerMap =
      typeof statusMessageOrHeaders === 'object' && statusMessageOrHeaders !== null
        ? statusMessageOrHeaders
        : typeof maybeHeaders === 'object' && maybeHeaders !== null
        ? maybeHeaders
        : undefined;

    if (headerMap) {
      for (const [k, v] of Object.entries(headerMap)) {
        if (v !== undefined) res.setHeader(k, v);
      }
    }

    ensureDecision();

    if (typeof statusMessageOrHeaders === 'string') {
      return origWriteHead(statusCode, statusMessageOrHeaders);
    }
    return origWriteHead(statusCode);
  } as typeof res.writeHead;

  res.write = function patchedWrite(
    chunk: unknown,
    encodingOrCallback?: BufferEncoding | ((error?: Error | null) => void),
    cb?: (error?: Error | null) => void
  ) {
    ensureDecision();
    if (compressor) {
      if (typeof encodingOrCallback === 'function') {
        return compressor.write(chunk as Uint8Array, encodingOrCallback);
      }
      if (encodingOrCallback !== undefined) {
        return compressor.write(chunk as Uint8Array, encodingOrCallback, cb);
      }
      return compressor.write(chunk as Uint8Array, cb);
    }
    if (typeof encodingOrCallback === 'function') {
      return origWrite(chunk, encodingOrCallback);
    }
    if (encodingOrCallback !== undefined) {
      return origWrite(chunk, encodingOrCallback, cb);
    }
    return origWrite(chunk);
  } as typeof res.write;

  res.end = function patchedEnd(
    chunk?: unknown,
    encodingOrCallback?: BufferEncoding | (() => void),
    cb?: () => void
  ) {
    if (typeof chunk === 'function') {
      ensureDecision(0);
      if (compressor) {
        compressor.end(chunk);
        return res;
      }
      return origEnd(chunk);
    }

    const len =
      chunk == null
        ? 0
        : Buffer.isBuffer(chunk)
        ? chunk.length
        : typeof chunk === 'string'
        ? Buffer.byteLength(chunk)
        : 1024;

    ensureDecision(len);
    if (compressor) {
      if (typeof encodingOrCallback === 'function') {
        compressor.end(chunk as Uint8Array, encodingOrCallback);
      } else if (encodingOrCallback !== undefined) {
        compressor.end(chunk as Uint8Array, encodingOrCallback, cb);
      } else {
        compressor.end(chunk as Uint8Array);
      }
      return res;
    }

    if (typeof encodingOrCallback === 'function') {
      return origEnd(chunk, encodingOrCallback);
    }
    if (encodingOrCallback !== undefined) {
      return origEnd(chunk, encodingOrCallback, cb);
    }
    return origEnd(chunk);
  } as typeof res.end;

  next();
}

function resolveOrigin(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const host =
    req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host') || 'localhost:3000';
  const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'http';
  return `${proto}://${host}`;
}

function computeInlineScriptHashes(htmlPath: string): string[] {
  try {
    if (!fs.existsSync(htmlPath)) return [];
    const html = fs.readFileSync(htmlPath, 'utf8');
    const hashes: string[] = [];
    const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let match: RegExpExecArray | null;
    while ((match = scriptRe.exec(html)) !== null) {
      const attrs = match[1] || '';
      const body = match[2] || '';
      if (/\bsrc\s*=/i.test(attrs)) continue;
      if (/\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
      if (!body.trim()) continue;
      const digest = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
      hashes.push(`'sha256-${digest}'`);
    }
    return hashes;
  } catch {
    return [];
  }
}

function injectSeoMetaIntoHtml(html: string, origin: string, reqPath: string): string {
  const cleanPath = reqPath === '/index.html' ? '/' : reqPath || '/';
  const canonicalUrl = `${origin}${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}`;
  const isNoIndex =
    cleanPath.startsWith('/admin') ||
    (cleanPath !== '/' && cleanPath !== '/index.html');

  let updated = html
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="\/pwa-512x512\.png"\s*\/?>/i,
      `<meta property="og:image" content="${origin}/pwa-512x512.png" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="\/pwa-512x512\.png"\s*\/?>/i,
      `<meta name="twitter:image" content="${origin}/pwa-512x512.png" />`
    )
    .replace(
      /"image":\s*"\/assets\/portrait\/mahnoor-800\.webp"/i,
      `"image": "${origin}/assets/portrait/mahnoor-800.webp"`
    );

  if (isNoIndex) {
    updated = updated.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      '<meta name="robots" content="noindex, nofollow" />'
    );
  } else if (!/<link\s+rel="canonical"/i.test(updated)) {
    updated = updated.replace(
      '</head>',
      `  <link rel="canonical" href="${canonicalUrl}" />\n  </head>`
    );
  }

  return updated;
}

function isSpaDocumentRequest(req: Request): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const reqPath = req.path || '/';
  if (
    reqPath.startsWith('/api') ||
    reqPath.startsWith('/uploads') ||
    reqPath.startsWith('/@') ||
    reqPath.startsWith('/src/') ||
    reqPath.startsWith('/node_modules/') ||
    reqPath.startsWith('/assets/')
  ) {
    return false;
  }
  // Skip file requests with extensions other than .html
  if (/\.[a-z0-9]{2,8}$/i.test(reqPath) && !reqPath.endsWith('.html')) {
    return false;
  }
  const accept = String(req.headers.accept || '');
  return accept.includes('text/html') || accept.includes('*/*') || accept === '';
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), 'dist');
  const rootHtmlPath = path.resolve(process.cwd(), 'index.html');
  const prodHtmlPath = path.join(distDir, 'index.html');

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Runtime Brotli / Gzip response compression (skips SSE & binary assets)
  app.use(compressionMiddleware);

  const inlineScriptHashes = computeInlineScriptHashes(
    isProd && fs.existsSync(prodHtmlPath) ? prodHtmlPath : rootHtmlPath
  );
  const prodScriptSrc =
    inlineScriptHashes.length > 0
      ? `script-src 'self' ${inlineScriptHashes.join(' ')}`
      : "script-src 'self' 'unsafe-inline'";

  // Security, CSP, COOP, HSTS & Crawler headers
  const cspHeader = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    isProd ? prodScriptSrc : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://api.github.com data: blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join('; ');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Content-Security-Policy', cspHeader);

    const forwardedProto = req
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();
    if (req.secure || forwardedProto === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    const reqPath = req.path || '/';
    const isKnownPublicPage = reqPath === '/' || reqPath === '/index.html';
    if (reqPath.startsWith('/admin') || reqPath.startsWith('/api/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    } else if (!reqPath.startsWith('/api/') && isKnownPublicPage) {
      res.setHeader('X-Robots-Tag', 'index, follow');
    } else if (isSpaDocumentRequest(req) && !isKnownPublicPage) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    next();
  });

  // Dynamic SEO endpoints for crawlers in both dev and production
  app.get('/robots.txt', (req, res) => {
    const origin = resolveOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        `    <loc>${origin}/</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>1.0</priority>',
        '  </url>',
        '</urlset>',
        '',
      ].join('\n')
    );
  });

  // Parse JSON payloads (3.5MB cap covers 2.5MB base64 image uploads safely)
  app.use(express.json({ limit: '3.5mb' }));
  app.use(express.text({ type: ['text/plain'], limit: '64kb' }));

  // Serve admin-uploaded images safely from UPLOADS_DIR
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

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Clean JSON & static error handler (malformed JSON bodies, oversized payloads, missing uploads)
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

  if (!isProd) {
    const publicDir = path.resolve(process.cwd(), 'public');
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'custom',
    });

    app.use(async (req, res, next) => {
      if (!isSpaDocumentRequest(req)) {
        next();
        return;
      }
      const rel = req.path.replace(/^\/+/, '');
      if (rel && rel !== 'index.html' && fs.existsSync(path.join(publicDir, rel))) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(rootHtmlPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const origin = resolveOrigin(req);
        const finalHtml = injectSeoMetaIntoHtml(transformed, origin, req.path);
        const isKnownRoute =
          req.path === '/' ||
          req.path === '/index.html' ||
          req.path.startsWith('/admin');
        res
          .status(isKnownRoute ? 200 : 404)
          .set({ 'Content-Type': 'text/html; charset=utf-8' })
          .end(finalHtml);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.endsWith('/index.html') || normalized.endsWith('/sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
          } else if (/\/assets\/[^/]+-[a-zA-Z0-9_-]{6,}\.(js|css|woff2?)$/i.test(normalized)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (
            normalized.includes('/assets/portrait/') ||
            normalized.includes('/src/assets/images/')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
          } else if (/\.(webp|avif|png|jpg|jpeg|svg|ico|woff2?)$/i.test(normalized)) {
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      if (!fs.existsSync(prodHtmlPath)) {
        res.status(404).send('Production build not found. Run npm run build first.');
        return;
      }
      const rawHtml = fs.readFileSync(prodHtmlPath, 'utf8');
      const origin = resolveOrigin(req);
      const finalHtml = injectSeoMetaIntoHtml(rawHtml, origin, req.path);
      const isKnownRoute =
        req.path === '/' ||
        req.path === '/index.html' ||
        req.path.startsWith('/admin');
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(isKnownRoute ? 200 : 404).send(finalHtml);
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Portfolio server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
