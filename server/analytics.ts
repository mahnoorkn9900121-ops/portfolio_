import crypto from 'node:crypto';
import type { Request, Response, Router } from 'express';
import express from 'express';
import type {
  AnalyticsDashboardResponse,
  BreakdownItem,
  LiveVisitorEntry,
  TimeSeriesPoint,
  VisitorSessionRow,
} from '../src/types/admin.ts';
import {
  checkRateLimit,
  getClientIp,
  requireAdminAuth,
  requireRole,
  type AuthenticatedRequest,
} from './auth.ts';
import { db, getSiteSettings } from './db.ts';

interface GeoLocationResult {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  timezone: string;
}

interface ActivePresence extends LiveVisitorEntry {
  lastHeartbeatMs: number;
}

const GEO_CACHE = new Map<string, { value: GeoLocationResult; expiresAt: number }>();
const LIVE_VISITORS = new Map<string, ActivePresence>();
const SSE_CLIENTS = new Set<Response>();
const ACTIVE_TTL_MS = 45_000;

const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  DE: 'Germany',
  FR: 'France',
  PK: 'Pakistan',
  IN: 'India',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  AU: 'Australia',
  NL: 'Netherlands',
  SG: 'Singapore',
  JP: 'Japan',
  BR: 'Brazil',
  ES: 'Spain',
  IT: 'Italy',
  SE: 'Sweden',
  TR: 'Turkey',
};

function isPrivateOrLoopbackIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/i, '').trim();
  if (!clean || clean === '::1' || clean === '127.0.0.1' || clean === 'localhost') {
    return true;
  }
  if (clean.startsWith('10.') || clean.startsWith('192.168.') || clean.startsWith('169.254.')) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)) {
    return true;
  }
  if (clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) {
    return true;
  }
  return false;
}

async function resolveApproximateGeo(
  req: Request,
  clientTimezone: string
): Promise<GeoLocationResult> {
  const tz = typeof clientTimezone === 'string' && clientTimezone.trim()
    ? clientTimezone.trim().slice(0, 64)
    : 'UTC';

  const headerCountryCode = String(
    req.headers['cf-ipcountry'] ||
      req.headers['x-appengine-country'] ||
      req.headers['x-vercel-ip-country'] ||
      ''
  )
    .trim()
    .toUpperCase();

  const headerCity = String(
    req.headers['x-appengine-city'] || req.headers['x-vercel-ip-city'] || ''
  ).trim();
  const headerRegion = String(
    req.headers['x-appengine-region'] || req.headers['x-vercel-ip-country-region'] || ''
  ).trim();

  if (headerCountryCode && headerCountryCode !== 'ZZ' && headerCountryCode !== 'XX') {
    return {
      country: COUNTRY_NAMES[headerCountryCode] || headerCountryCode,
      countryCode: headerCountryCode,
      region: headerRegion || 'Approximate Region',
      city: headerCity || 'Unknown',
      timezone: tz,
    };
  }

  const rawIp = getClientIp(req).replace(/^::ffff:/i, '').trim();
  if (isPrivateOrLoopbackIp(rawIp)) {
    return {
      country: 'Local / Preview',
      countryCode: 'XX',
      region: 'Local Network',
      city: 'Localhost',
      timezone: tz,
    };
  }

  const ipHash = crypto.createHash('sha256').update(rawIp).digest('hex');
  const cached = GEO_CACHE.get(ipHash);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.value, timezone: cached.value.timezone || tz };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const resp = await fetch(
      `https://ipwho.is/${encodeURIComponent(rawIp)}?fields=success,country,country_code,region,city,timezone`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (resp.ok) {
      const data = (await resp.json()) as {
        success?: boolean;
        country?: string;
        country_code?: string;
        region?: string;
        city?: string;
        timezone?: { id?: string } | string;
      };
      if (data.success && data.country) {
        const resolvedTz =
          typeof data.timezone === 'object' && data.timezone?.id
            ? data.timezone.id
            : typeof data.timezone === 'string'
            ? data.timezone
            : tz;
        const result: GeoLocationResult = {
          country: String(data.country).slice(0, 80),
          countryCode: String(data.country_code || 'XX').toUpperCase().slice(0, 4),
          region: String(data.region || 'Unknown').slice(0, 80),
          city: String(data.city || 'Unknown').slice(0, 80),
          timezone: resolvedTz.slice(0, 64),
        };
        GEO_CACHE.set(ipHash, {
          value: result,
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        });
        return result;
      }
    }
  } catch {
    // Geo lookup failure safely falls back to timezone/unknown without blocking tracking
  }

  return {
    country: 'Unknown',
    countryCode: 'XX',
    region: 'Unknown',
    city: 'Unknown',
    timezone: tz,
  };
}

function parseUserAgent(uaRaw: string): {
  deviceType: string;
  browser: string;
  os: string;
} {
  const ua = uaRaw || '';
  const lower = ua.toLowerCase();

  let deviceType = 'Desktop';
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    deviceType = 'Tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(ua)) {
    deviceType = 'Mobile';
  }

  let browser = 'Other';
  if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('chrome/') && !lower.includes('edg/')) browser = 'Chrome';
  else if (lower.includes('firefox/')) browser = 'Firefox';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';

  let os = 'Other';
  if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ipod')) os = 'iOS';
  else if (lower.includes('mac os x') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('linux')) os = 'Linux';

  return { deviceType, browser, os };
}

function parseReferrerSource(referrerRaw: string, hostHeader: string): {
  referrer: string;
  trafficSource: string;
} {
  if (!referrerRaw || typeof referrerRaw !== 'string' || !referrerRaw.trim()) {
    return { referrer: 'Direct', trafficSource: 'Direct' };
  }
  try {
    const parsed = new URL(referrerRaw.trim());
    const host = parsed.hostname.toLowerCase();
    const currentHost = hostHeader.split(':')[0].toLowerCase();
    if (!host || host === currentHost) {
      return { referrer: 'Direct', trafficSource: 'Direct' };
    }
    if (host.includes('github.com')) return { referrer: host, trafficSource: 'GitHub' };
    if (host.includes('linkedin.com') || host === 'lnkd.in') {
      return { referrer: host, trafficSource: 'LinkedIn' };
    }
    if (host.includes('google.')) return { referrer: host, trafficSource: 'Google Search' };
    if (host.includes('bing.com')) return { referrer: host, trafficSource: 'Bing Search' };
    if (host.includes('twitter.com') || host === 'x.com' || host === 't.co') {
      return { referrer: host, trafficSource: 'X / Twitter' };
    }
    if (host.includes('vercel.app') || host.includes('vercel.com')) {
      return { referrer: host, trafficSource: 'Vercel' };
    }
    return { referrer: host.slice(0, 120), trafficSource: `Referral (${host.slice(0, 40)})` };
  } catch {
    return { referrer: 'Direct', trafficSource: 'Direct' };
  }
}

function getLiveVisitorsSnapshot(): LiveVisitorEntry[] {
  const now = Date.now();
  const active: LiveVisitorEntry[] = [];
  for (const [key, entry] of LIVE_VISITORS.entries()) {
    if (now - entry.lastHeartbeatMs > ACTIVE_TTL_MS) {
      LIVE_VISITORS.delete(key);
    } else {
      const { lastHeartbeatMs: _ignored, ...publicEntry } = entry;
      active.push(publicEntry);
    }
  }
  active.sort(
    (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime()
  );
  return active;
}

function broadcastLiveSnapshot(): void {
  if (SSE_CLIENTS.size === 0) return;
  const snapshot = getLiveVisitorsSnapshot();
  const payload = `event: snapshot\ndata: ${JSON.stringify({ visitors: snapshot })}\n\n`;
  for (const client of SSE_CLIENTS) {
    try {
      client.write(payload);
    } catch {
      SSE_CLIENTS.delete(client);
    }
  }
}

setInterval(() => {
  const before = LIVE_VISITORS.size;
  const snapshot = getLiveVisitorsSnapshot();
  if (SSE_CLIENTS.size > 0 && (before !== snapshot.length || snapshot.length > 0)) {
    broadcastLiveSnapshot();
  }
}, 10_000).unref();

export function recordConversionEvent(
  eventType: 'cv_download' | 'chatbot_interaction' | 'project_click',
  label = '',
  sessionId = '',
  visitorId = ''
): void {
  try {
    db.prepare(
      'INSERT INTO analytics_events (id, session_id, visitor_id, event_type, label, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      crypto.randomUUID(),
      sessionId.slice(0, 64),
      visitorId.slice(0, 64),
      eventType,
      label.slice(0, 140),
      new Date().toISOString()
    );
  } catch {
    // Non-fatal analytics write
  }
}

export function runRetentionCleanup(daysOverride?: number): number {
  const settings = getSiteSettings();
  const days = daysOverride ?? settings.dataRetentionDays;
  if (!days || days <= 0) return 0;
  const cutoffIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const res = db
    .prepare('DELETE FROM analytics_sessions WHERE last_activity_at < ?')
    .run(cutoffIso);
  db.prepare('DELETE FROM analytics_events WHERE created_at < ?').run(cutoffIso);
  return Number(res.changes ?? 0);
}

runRetentionCleanup();
setInterval(() => runRetentionCleanup(), 6 * 60 * 60 * 1000).unref();

function sanitizeId(raw: unknown, maxLen = 64): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
}

function buildTimeSeries(
  fromIso: string,
  toIso: string,
  granularity: 'daily' | 'weekly' | 'monthly' | 'yearly'
): TimeSeriesPoint[] {
  let expr = "strftime('%Y-%m-%d', first_visit_at)";
  let pvExpr = "strftime('%Y-%m-%d', entered_at)";
  let evExpr = "strftime('%Y-%m-%d', created_at)";
  if (granularity === 'weekly') {
    expr = "strftime('%Y-W%W', first_visit_at)";
    pvExpr = "strftime('%Y-W%W', entered_at)";
    evExpr = "strftime('%Y-W%W', created_at)";
  } else if (granularity === 'monthly') {
    expr = "strftime('%Y-%m', first_visit_at)";
    pvExpr = "strftime('%Y-%m', entered_at)";
    evExpr = "strftime('%Y-%m', created_at)";
  } else if (granularity === 'yearly') {
    expr = "strftime('%Y', first_visit_at)";
    pvExpr = "strftime('%Y', entered_at)";
    evExpr = "strftime('%Y', created_at)";
  }

  const sessionRows = db
    .prepare(
      `SELECT ${expr} AS bucket,
              COUNT(*) AS visitors,
              COUNT(DISTINCT visitor_id) AS unique_visitors
       FROM analytics_sessions
       WHERE first_visit_at >= ? AND first_visit_at <= ?
       GROUP BY bucket
       ORDER BY bucket ASC`
    )
    .all(fromIso, toIso) as Array<{
    bucket: string;
    visitors: number;
    unique_visitors: number;
  }>;

  const pvRows = db
    .prepare(
      `SELECT ${pvExpr} AS bucket, COUNT(*) AS page_views
       FROM analytics_pageviews
       WHERE entered_at >= ? AND entered_at <= ?
       GROUP BY bucket`
    )
    .all(fromIso, toIso) as Array<{ bucket: string; page_views: number }>;

  const evRows = db
    .prepare(
      `SELECT ${evExpr} AS bucket,
              SUM(CASE WHEN event_type = 'chatbot_interaction' THEN 1 ELSE 0 END) AS chat_count,
              SUM(CASE WHEN event_type = 'cv_download' THEN 1 ELSE 0 END) AS cv_count
       FROM analytics_events
       WHERE created_at >= ? AND created_at <= ?
       GROUP BY bucket`
    )
    .all(fromIso, toIso) as Array<{ bucket: string; chat_count: number; cv_count: number }>;

  const pvMap = new Map(pvRows.map((r) => [r.bucket, Number(r.page_views)]));
  const sessMap = new Map(
    sessionRows.map((r) => [
      r.bucket,
      { visitors: Number(r.visitors), uniqueVisitors: Number(r.unique_visitors) },
    ])
  );
  const evMap = new Map(
    evRows.map((r) => [
      r.bucket,
      { chatbot: Number(r.chat_count || 0), cv: Number(r.cv_count || 0) },
    ])
  );

  const buckets = new Set<string>([...sessMap.keys(), ...pvMap.keys(), ...evMap.keys()]);
  if (granularity === 'daily') {
    const start = new Date(fromIso);
    const end = new Date(toIso);
    const diffDays = Math.min(90, Math.max(0, Math.ceil((end.getTime() - start.getTime()) / 86_400_000)));
    if (diffDays <= 45) {
      for (let i = 0; i <= diffDays; i++) {
        const d = new Date(start.getTime() + i * 86_400_000);
        buckets.add(d.toISOString().slice(0, 10));
      }
    }
  }

  return Array.from(buckets)
    .sort()
    .map((bucket) => {
      const s = sessMap.get(bucket);
      const e = evMap.get(bucket);
      return {
        bucket,
        label: bucket,
        visitors: s?.visitors ?? 0,
        uniqueVisitors: s?.uniqueVisitors ?? 0,
        pageViews: pvMap.get(bucket) ?? 0,
        chatbotInteractions: e?.chatbot ?? 0,
        cvDownloads: e?.cv ?? 0,
      };
    });
}

export function buildAnalyticsDashboard(params: {
  from?: string;
  to?: string;
  granularity?: string;
}): AnalyticsDashboardResponse {
  const now = new Date();
  const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const fromDate = params.from && !Number.isNaN(Date.parse(params.from))
    ? new Date(params.from)
    : defaultFrom;
  const toDate = params.to && !Number.isNaN(Date.parse(params.to))
    ? new Date(params.to)
    : now;

  if (params.to && /^\d{4}-\d{2}-\d{2}$/.test(params.to)) {
    toDate.setUTCHours(23, 59, 59, 999);
  }

  const fromIso = fromDate.toISOString();
  const toIso = toDate.toISOString();

  const validGranularities = ['daily', 'weekly', 'monthly', 'yearly'] as const;
  const granularity = validGranularities.includes(
    params.granularity as (typeof validGranularities)[number]
  )
    ? (params.granularity as (typeof validGranularities)[number])
    : 'daily';

  const totalsRow = db
    .prepare(
      `SELECT
         COUNT(*) AS total_visitors,
         COUNT(DISTINCT visitor_id) AS unique_visitors,
         SUM(CASE WHEN is_returning = 1 THEN 1 ELSE 0 END) AS returning_visitors,
         SUM(CASE WHEN is_returning = 0 THEN 1 ELSE 0 END) AS new_visitors
       FROM analytics_sessions
       WHERE first_visit_at >= ? AND first_visit_at <= ?`
    )
    .get(fromIso, toIso) as Record<string, number | null>;

  const pvTotalRow = db
    .prepare(
      'SELECT COUNT(*) AS total_pv, COALESCE(AVG(duration_seconds), 0) AS avg_dur FROM analytics_pageviews WHERE entered_at >= ? AND entered_at <= ?'
    )
    .get(fromIso, toIso) as { total_pv: number; avg_dur: number };

  const eventsRow = db
    .prepare(
      `SELECT
         SUM(CASE WHEN event_type = 'cv_download' THEN 1 ELSE 0 END) AS cv_downloads,
         SUM(CASE WHEN event_type = 'chatbot_interaction' THEN 1 ELSE 0 END) AS chatbot_interactions,
         SUM(CASE WHEN event_type = 'project_click' THEN 1 ELSE 0 END) AS project_clicks
       FROM analytics_events
       WHERE created_at >= ? AND created_at <= ?`
    )
    .get(fromIso, toIso) as {
    cv_downloads: number | null;
    chatbot_interactions: number | null;
    project_clicks: number | null;
  };

  const projectRow = db
    .prepare(
      'SELECT COUNT(*) AS total, SUM(CASE WHEN featured = 1 THEN 1 ELSE 0 END) AS featured FROM cms_projects WHERE visible = 1'
    )
    .get() as { total: number; featured: number | null };

  const messageRow = db
    .prepare(
      "SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'unread' THEN 1 ELSE 0 END) AS unread FROM contact_messages"
    )
    .get() as { total: number; unread: number | null };

  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();

  const periodRow = db
    .prepare(
      `SELECT
         SUM(CASE WHEN first_visit_at >= ? THEN 1 ELSE 0 END) AS daily,
         SUM(CASE WHEN first_visit_at >= ? THEN 1 ELSE 0 END) AS weekly,
         SUM(CASE WHEN first_visit_at >= ? THEN 1 ELSE 0 END) AS monthly,
         SUM(CASE WHEN first_visit_at >= ? THEN 1 ELSE 0 END) AS yearly
       FROM analytics_sessions`
    )
    .get(dayAgo, weekAgo, monthAgo, yearAgo) as Record<string, number | null>;

  const countries = (
    db
      .prepare(
        `SELECT country AS name, country_code AS code, COUNT(*) AS value, SUM(total_pageviews) AS secondary
         FROM analytics_sessions
         WHERE first_visit_at >= ? AND first_visit_at <= ?
         GROUP BY country, country_code
         ORDER BY value DESC
         LIMIT 50`
      )
      .all(fromIso, toIso) as Array<{
      name: string;
      code: string;
      value: number;
      secondary: number;
    }>
  ).map((r) => ({
    name: r.name,
    code: r.code,
    value: Number(r.value),
    secondary: Number(r.secondary || 0),
  }));

  const groupBreakdown = (column: 'device_type' | 'browser' | 'os' | 'traffic_source'): BreakdownItem[] => {
    const rows = db
      .prepare(
        `SELECT ${column} AS name, COUNT(*) AS value
         FROM analytics_sessions
         WHERE first_visit_at >= ? AND first_visit_at <= ?
         GROUP BY ${column}
         ORDER BY value DESC
         LIMIT 12`
      )
      .all(fromIso, toIso) as Array<{ name: string; value: number }>;
    return rows.map((r) => ({ name: r.name, value: Number(r.value) }));
  };

  const popularPages = (
    db
      .prepare(
        `SELECT section_name AS name, COUNT(*) AS value, ROUND(AVG(duration_seconds)) AS secondary
         FROM analytics_pageviews
         WHERE entered_at >= ? AND entered_at <= ?
         GROUP BY section_name
         ORDER BY value DESC
         LIMIT 12`
      )
      .all(fromIso, toIso) as Array<{ name: string; value: number; secondary: number }>
  ).map((r) => ({
    name: r.name,
    value: Number(r.value),
    secondary: Number(r.secondary || 0),
  }));

  const newVisitors = Number(totalsRow.new_visitors ?? 0);
  const returningVisitors = Number(totalsRow.returning_visitors ?? 0);

  const sessionRows = db
    .prepare(
      `SELECT s.*,
              COALESCE((SELECT SUM(duration_seconds) FROM analytics_pageviews p WHERE p.session_id = s.session_id), 0) AS total_duration
       FROM analytics_sessions s
       WHERE s.first_visit_at >= ? AND s.first_visit_at <= ?
       ORDER BY s.last_activity_at DESC
       LIMIT 100`
    )
    .all(fromIso, toIso) as Array<Record<string, unknown>>;

  const pvStmt = db.prepare(
    'SELECT DISTINCT section_name FROM analytics_pageviews WHERE session_id = ? ORDER BY entered_at ASC'
  );

  const recentSessions: VisitorSessionRow[] = sessionRows.map((row) => {
    const pages = (pvStmt.all(String(row.session_id)) as Array<{ section_name: string }>).map(
      (p) => p.section_name
    );
    return {
      sessionId: String(row.session_id),
      visitorId: String(row.visitor_id),
      firstVisitAt: String(row.first_visit_at),
      lastActivityAt: String(row.last_activity_at),
      visitCount: Number(row.visit_count),
      totalPageviews: Number(row.total_pageviews),
      isReturning: Number(row.is_returning) === 1,
      referrer: String(row.referrer),
      trafficSource: String(row.traffic_source),
      deviceType: String(row.device_type),
      browser: String(row.browser),
      os: String(row.os),
      screenResolution: String(row.screen_resolution),
      country: String(row.country),
      countryCode: String(row.country_code),
      region: String(row.region),
      city: String(row.city),
      timezone: String(row.timezone),
      totalDurationSeconds: Number(row.total_duration ?? 0),
      pagesVisited: pages,
    };
  });

  const onlineNow = getLiveVisitorsSnapshot().length;

  return {
    overview: {
      totalVisitors: Number(totalsRow.total_visitors ?? 0),
      totalPageViews: Number(pvTotalRow.total_pv ?? 0),
      uniqueVisitors: Number(totalsRow.unique_visitors ?? 0),
      returningVisitors,
      newVisitors,
      onlineNow,
      totalProjects: Number(projectRow.total ?? 0),
      featuredProjects: Number(projectRow.featured ?? 0),
      totalMessages: Number(messageRow.total ?? 0),
      unreadMessages: Number(messageRow.unread ?? 0),
      avgSessionDurationSeconds: Math.round(Number(pvTotalRow.avg_dur ?? 0)),
      dailyVisitors: Number(periodRow.daily ?? 0),
      weeklyVisitors: Number(periodRow.weekly ?? 0),
      monthlyVisitors: Number(periodRow.monthly ?? 0),
      yearlyVisitors: Number(periodRow.yearly ?? 0),
      cvDownloads: Number(eventsRow.cv_downloads ?? 0),
      chatbotInteractions: Number(eventsRow.chatbot_interactions ?? 0),
      projectClicks: Number(eventsRow.project_clicks ?? 0),
    },
    granularity,
    range: { from: fromIso, to: toIso },
    timeSeries: buildTimeSeries(fromIso, toIso, granularity),
    countries,
    devices: groupBreakdown('device_type'),
    browsers: groupBreakdown('browser'),
    operatingSystems: groupBreakdown('os'),
    trafficSources: groupBreakdown('traffic_source'),
    popularPages,
    newVsReturning: [
      { name: 'New Visitors', value: newVisitors },
      { name: 'Returning Visitors', value: returningVisitors },
    ],
    recentSessions,
  };
}

export function createPublicAnalyticsRouter(): Router {
  const router = express.Router();

  router.post('/track', async (req: Request, res: Response) => {
    const settings = getSiteSettings();
    if (!settings.analyticsEnabled) {
      res.status(204).end();
      return;
    }
    if (settings.respectDnt && req.headers.dnt === '1') {
      res.status(204).end();
      return;
    }

    const clientIp = getClientIp(req);
    const limit = checkRateLimit(`track:${clientIp}`, 120, 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Rate limit exceeded.' });
      return;
    }

    const body = req.body ?? {};
    const sessionId = sanitizeId(body.sessionId) || crypto.randomUUID();
    const visitorId = sanitizeId(body.visitorId) || crypto.randomUUID();
    const pagePath =
      typeof body.pagePath === 'string' ? body.pagePath.slice(0, 120) : '/';
    const sectionName =
      typeof body.sectionName === 'string' && body.sectionName.trim()
        ? body.sectionName.trim().slice(0, 60)
        : 'Overview';
    const screenResolution =
      typeof body.screenResolution === 'string' && /^\d{2,5}x\d{2,5}$/.test(body.screenResolution)
        ? body.screenResolution
        : 'Unknown';
    const durationSeconds = Math.min(
      3600,
      Math.max(0, Math.round(Number(body.durationSeconds) || 0))
    );

    const ua = String(req.headers['user-agent'] || '');
    const { deviceType, browser, os } = parseUserAgent(ua);
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    const { referrer, trafficSource } = parseReferrerSource(body.referrer, hostHeader);
    const geo = await resolveApproximateGeo(req, body.timezone);
    const now = new Date().toISOString();

    const existingSession = db
      .prepare('SELECT session_id, total_pageviews FROM analytics_sessions WHERE session_id = ?')
      .get(sessionId) as { session_id: string; total_pageviews: number } | undefined;

    if (!existingSession) {
      const priorStats = db
        .prepare('SELECT COUNT(*) AS visits FROM analytics_sessions WHERE visitor_id = ?')
        .get(visitorId) as { visits: number };
      const visitCount = Number(priorStats.visits || 0) + 1;
      const isReturning = visitCount > 1 ? 1 : 0;

      db.prepare(
        `INSERT INTO analytics_sessions (
          session_id, visitor_id, first_visit_at, last_activity_at, visit_count, total_pageviews,
          is_returning, referrer, traffic_source, device_type, browser, os, screen_resolution,
          country, country_code, region, city, timezone
        ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        sessionId,
        visitorId,
        now,
        now,
        visitCount,
        isReturning,
        referrer,
        trafficSource,
        deviceType,
        browser,
        os,
        screenResolution,
        geo.country,
        geo.countryCode,
        geo.region,
        geo.city,
        geo.timezone
      );
    } else {
      db.prepare(
        'UPDATE analytics_sessions SET last_activity_at = ?, total_pageviews = total_pageviews + 1 WHERE session_id = ?'
      ).run(now, sessionId);
    }

    const pageviewId = crypto.randomUUID();
    db.prepare(
      'INSERT INTO analytics_pageviews (id, session_id, visitor_id, page_path, section_name, entered_at, duration_seconds) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(pageviewId, sessionId, visitorId, pagePath, sectionName, now, durationSeconds);

    const existingPresence = LIVE_VISITORS.get(sessionId);
    LIVE_VISITORS.set(sessionId, {
      sessionId,
      visitorId,
      currentPage: pagePath,
      currentSection: sectionName,
      country: geo.country,
      countryCode: geo.countryCode,
      region: geo.region,
      city: geo.city,
      timezone: geo.timezone,
      deviceType,
      browser,
      os,
      startedAt: existingPresence?.startedAt || now,
      lastActivityAt: now,
      pageCount: (existingPresence?.pageCount || 0) + 1,
      lastHeartbeatMs: Date.now(),
    });
    broadcastLiveSnapshot();

    res.status(201).json({ pageviewId, sessionId });
  });

  router.post('/event', (req: Request, res: Response) => {
    const settings = getSiteSettings();
    if (!settings.analyticsEnabled) {
      res.status(204).end();
      return;
    }
    if (settings.respectDnt && req.headers.dnt === '1') {
      res.status(204).end();
      return;
    }

    const clientIp = getClientIp(req);
    const limit = checkRateLimit(`event:${clientIp}`, 60, 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({ error: 'Rate limit exceeded.' });
      return;
    }

    const body = req.body ?? {};
    const eventType = body.eventType;
    if (
      eventType !== 'cv_download' &&
      eventType !== 'chatbot_interaction' &&
      eventType !== 'project_click'
    ) {
      res.status(400).json({ error: 'Unsupported analytics event type.' });
      return;
    }

    const sessionId = sanitizeId(body.sessionId);
    const visitorId = sanitizeId(body.visitorId);
    const label = typeof body.label === 'string' ? body.label.trim().slice(0, 140) : '';
    recordConversionEvent(eventType, label, sessionId, visitorId);
    res.status(201).json({ ok: true });
  });

  router.post('/heartbeat', (req: Request, res: Response) => {
    const settings = getSiteSettings();
    if (!settings.analyticsEnabled) {
      res.status(204).end();
      return;
    }

    let body = req.body ?? {};
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }
    const sessionId = sanitizeId(body?.sessionId);
    const pageviewId = sanitizeId(body?.pageviewId);
    const sectionName =
      typeof body?.sectionName === 'string' && body.sectionName.trim()
        ? body.sectionName.trim().slice(0, 60)
        : undefined;
    const durationDelta = Math.min(120, Math.max(0, Math.round(Number(body?.durationSeconds) || 0)));

    if (!sessionId) {
      res.status(400).json({ error: 'Invalid sessionId' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE analytics_sessions SET last_activity_at = ? WHERE session_id = ?').run(
      now,
      sessionId
    );
    if (pageviewId && durationDelta > 0) {
      db.prepare(
        'UPDATE analytics_pageviews SET duration_seconds = MIN(7200, duration_seconds + ?) WHERE id = ? AND session_id = ?'
      ).run(durationDelta, pageviewId, sessionId);
    }

    const presence = LIVE_VISITORS.get(sessionId);
    if (presence) {
      presence.lastHeartbeatMs = Date.now();
      presence.lastActivityAt = now;
      if (sectionName) presence.currentSection = sectionName;
      broadcastLiveSnapshot();
    }

    res.json({ ok: true });
  });

  router.post('/leave', (req: Request, res: Response) => {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }
    const sessionId = sanitizeId(body?.sessionId);
    const pageviewId = sanitizeId(body?.pageviewId);
    const durationDelta = Math.min(300, Math.max(0, Math.round(Number(body?.durationSeconds) || 0)));

    if (pageviewId && sessionId && durationDelta > 0) {
      db.prepare(
        'UPDATE analytics_pageviews SET duration_seconds = MIN(7200, duration_seconds + ?) WHERE id = ? AND session_id = ?'
      ).run(durationDelta, pageviewId, sessionId);
    }

    if (sessionId && LIVE_VISITORS.has(sessionId)) {
      LIVE_VISITORS.delete(sessionId);
      broadcastLiveSnapshot();
    }
    res.status(204).end();
  });

  return router;
}

export function createAdminAnalyticsRouter(): Router {
  const router = express.Router();
  router.use(requireAdminAuth);

  router.get('/dashboard', (req: AuthenticatedRequest, res: Response) => {
    const dashboard = buildAnalyticsDashboard({
      from: typeof req.query.from === 'string' ? req.query.from : undefined,
      to: typeof req.query.to === 'string' ? req.query.to : undefined,
      granularity:
        typeof req.query.granularity === 'string' ? req.query.granularity : undefined,
    });
    res.json(dashboard);
  });

  router.get('/live', (req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    SSE_CLIENTS.add(res);
    const initial = getLiveVisitorsSnapshot();
    res.write(`event: snapshot\ndata: ${JSON.stringify({ visitors: initial })}\n\n`);

    req.on('close', () => {
      SSE_CLIENTS.delete(res);
    });
  });

  router.post(
    '/purge',
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const { scope, olderThanDays } = req.body ?? {};
      let deleted = 0;
      if (scope === 'all') {
        const result = db.prepare('DELETE FROM analytics_sessions').run();
        db.prepare('DELETE FROM analytics_events').run();
        deleted = Number(result.changes ?? 0);
        LIVE_VISITORS.clear();
        broadcastLiveSnapshot();
      } else {
        const days = Math.max(1, Math.min(3650, Number(olderThanDays) || 90));
        deleted = runRetentionCleanup(days);
      }
      res.json({ ok: true, deletedSessions: deleted });
    }
  );

  return router;
}
