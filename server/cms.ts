import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, Router } from 'express';
import express from 'express';
import { DEVELOPER_PROFILE, HIDDEN_REPO_NAMES, inferProjectMeta } from '../src/data/profile.ts';
import type {
  ContactMessage,
  ContactMessageStatus,
  SiteAdminSettings,
} from '../src/types/admin.ts';
import type {
  CmsBlogPost,
  CmsCertificate,
  CmsChatbotKnowledge,
  CmsExperienceEntry,
  CmsProfile,
  CmsProject,
  CmsSkillCategory,
} from '../src/types/cms.ts';
import {
  checkRateLimit,
  getClientIp,
  requireAdminAuth,
  requireRole,
  validateEmail,
  type AuthenticatedRequest,
} from './auth.ts';
import { generateGroundedChatReply, invalidateChatCache } from './chat.ts';
import {
  db,
  getCmsBlogPosts,
  getCmsCertificates,
  getCmsChatbotKnowledge,
  getCmsExperience,
  getCmsProfile,
  getCmsProjects,
  getCmsSkillCategories,
  getMediaAssets,
  getSiteSettings,
  saveCmsProfile,
  saveSiteSettings,
  UPLOADS_DIR,
} from './db.ts';

function sanitizeSafeUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed.slice(0, 500);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return '';
  }
  return '';
}

function detectImageType(buf: Buffer): 'png' | 'jpg' | 'webp' | 'gif' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return 'gif';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const KNOWN_VERCEL_DEMOS: Record<string, string> = {
  'SOLIS-ATELIER': 'https://solisatelier.vercel.app',
  'E-commerce-website': 'https://ecommercewebsite-dun-eta.vercel.app',
  'E-commerce.': 'https://ecommercestore-blond.vercel.app',
  'chrono-void': 'https://chrono-void-jade.vercel.app',
  jobportal: 'https://jobportal-one-alpha.vercel.app',
  'ludo-champion': 'https://ludo-champion.vercel.app',
};

function sanitizeStringArray(raw: unknown, maxItems = 12, maxLen = 280): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().slice(0, maxLen))
    .slice(0, maxItems);
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return base || `article-${Date.now().toString(36)}`;
}

const GH_LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#0284C7',
  JavaScript: '#0EA5E9',
  Python: '#14B8A6',
  'Jupyter Notebook': '#6366F1',
  HTML: '#38BDF8',
  CSS: '#0369A1',
  SCSS: '#0D9488',
  Shell: '#475569',
  Other: '#94A3B8',
};

interface ServerGitHubPortfolioPayload {
  user: Record<string, unknown>;
  repos: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  languages: Array<{ language: string; count: number; percentage: number; color: string }>;
  totalStars: number;
  totalForks: number;
  liveDemoCount: number;
  rateLimit: { remaining: number | null; limit: number | null; resetAt: string | null };
  fetchedAt: string;
  degraded?: boolean;
}

const GITHUB_PORTFOLIO_TTL_MS = 15 * 60 * 1000;
const GITHUB_LANG_TTL_MS = 60 * 60 * 1000;
let githubPortfolioCache: {
  handle: string;
  expiresAt: number;
  lastManualRefreshAt: number;
  data: ServerGitHubPortfolioPayload;
} | null = null;
const githubLangCache = new Map<
  string,
  { expiresAt: number; data: Record<string, number> }
>();

function computeServerLanguageStats(
  repos: Array<{ language?: unknown }>
): Array<{ language: string; count: number; percentage: number; color: string }> {
  const counts = new Map<string, number>();
  let categorizedTotal = 0;
  for (const repo of repos) {
    if (typeof repo.language === 'string' && repo.language.trim()) {
      const lang = repo.language.trim();
      counts.set(lang, (counts.get(lang) ?? 0) + 1);
      categorizedTotal += 1;
    }
  }
  if (categorizedTotal === 0) return [];
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([language, count]) => ({
      language,
      count,
      percentage: Math.round((count / categorizedTotal) * 1000) / 10,
      color: GH_LANGUAGE_COLORS[language] ?? GH_LANGUAGE_COLORS.Other,
    }));
}

function buildCmsGitHubFallback(handle: string): ServerGitHubPortfolioPayload {
  const profile = getCmsProfile();
  const cmsProjects = getCmsProjects(false);
  const repos = cmsProjects
    .filter((p) => !HIDDEN_REPO_NAMES.has((p.repoName || p.title).trim().toLowerCase()))
    .map((p, index) => ({
      id: 900000 + index,
      name: p.repoName || p.title,
      full_name: `${handle}/${p.repoName || p.title}`,
      description: p.description || null,
      html_url: p.githubUrl || profile.githubUrl,
      homepage: p.liveUrl || null,
      language: p.language || 'TypeScript',
      stargazers_count: 0,
      watchers_count: 0,
      forks_count: 0,
      open_issues_count: 0,
      topics: [],
      fork: false,
      archived: false,
      default_branch: 'main',
      size: 0,
      created_at: p.createdAt,
      updated_at: p.updatedAt,
      pushed_at: p.updatedAt,
    }));

  const liveDemoCount = repos.filter(
    (r) => typeof r.homepage === 'string' && r.homepage.trim().length > 0
  ).length;

  return {
    user: {
      login: handle,
      name: profile.displayName,
      avatar_url: '',
      bio: profile.aboutSummary || profile.roleTitle,
      location: profile.location || null,
      blog: '',
      company: null,
      twitter_username: null,
      public_repos: repos.length,
      public_gists: 0,
      followers: 0,
      following: 0,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: new Date().toISOString(),
      html_url: profile.githubUrl,
    },
    repos,
    events: [],
    languages: computeServerLanguageStats(repos),
    totalStars: 0,
    totalForks: 0,
    liveDemoCount,
    rateLimit: { remaining: null, limit: null, resetAt: null },
    fetchedAt: new Date().toISOString(),
    degraded: true,
  };
}

function buildGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'mahnoor-portfolio-server',
  };
  const token = (process.env.GITHUB_TOKEN || '').trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function createPublicPortfolioRouter(): Router {
  const router = express.Router();

  router.get('/portfolio', (_req: Request, res: Response) => {
    const profile = getCmsProfile();
    const projects = getCmsProjects(false);
    const skills = getCmsSkillCategories();
    const experience = getCmsExperience();
    const certificates = getCmsCertificates();
    const blogPosts = getCmsBlogPosts(false);
    const fullSettings = getSiteSettings();

    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.json({
      profile,
      projects,
      skills,
      experience,
      certificates,
      blogPosts,
      settings: {
        siteName: fullSettings.siteName,
        analyticsEnabled: fullSettings.analyticsEnabled,
        respectDnt: fullSettings.respectDnt,
        consentRequired: fullSettings.consentRequired,
        consentBannerText: fullSettings.consentBannerText,
      },
    });
  });

  router.get('/github/portfolio', async (req: Request, res: Response) => {
    const profile = getCmsProfile();
    const handle = (profile.handle || 'mahnoorkn9900121-ops').trim();
    const forceRefresh = req.query.refresh === '1';
    const now = Date.now();

    if (
      githubPortfolioCache &&
      githubPortfolioCache.handle === handle &&
      (!forceRefresh || now - githubPortfolioCache.lastManualRefreshAt < 30_000) &&
      now < githubPortfolioCache.expiresAt
    ) {
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
      res.json(githubPortfolioCache.data);
      return;
    }

    try {
      const headers = buildGitHubHeaders();
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`, {
          headers,
          signal: AbortSignal.timeout(5000),
        }),
        fetch(
          `https://api.github.com/users/${encodeURIComponent(handle)}/repos?per_page=100&sort=updated`,
          {
            headers,
            signal: AbortSignal.timeout(5000),
          }
        ),
      ]);

      if (!userRes.ok || !reposRes.ok) {
        const fallback =
          githubPortfolioCache && githubPortfolioCache.handle === handle
            ? { ...githubPortfolioCache.data, degraded: true }
            : buildCmsGitHubFallback(handle);
        githubPortfolioCache = {
          handle,
          expiresAt: now + 2 * 60 * 1000,
          lastManualRefreshAt: now,
          data: fallback,
        };
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
        res.json(fallback);
        return;
      }

      const [userRaw, reposRaw] = (await Promise.all([
        userRes.json(),
        reposRes.json(),
      ])) as [Record<string, unknown>, Array<Record<string, unknown>>];

      let events: Array<Record<string, unknown>> = [];
      try {
        const eventsRes = await fetch(
          `https://api.github.com/users/${encodeURIComponent(handle)}/events/public?per_page=30`,
          { headers, signal: AbortSignal.timeout(3500) }
        );
        if (eventsRes.ok) {
          const parsedEvents = await eventsRes.json();
          if (Array.isArray(parsedEvents)) events = parsedEvents;
        }
      } catch {
        events = [];
      }

      const repos = (Array.isArray(reposRaw) ? reposRaw : []).filter((r) => {
        const name = typeof r.name === 'string' ? r.name.trim().toLowerCase() : '';
        return Boolean(name) && !HIDDEN_REPO_NAMES.has(name);
      });

      const totalStars = repos.reduce(
        (sum, r) => sum + (typeof r.stargazers_count === 'number' ? r.stargazers_count : 0),
        0
      );
      const totalForks = repos.reduce(
        (sum, r) => sum + (typeof r.forks_count === 'number' ? r.forks_count : 0),
        0
      );
      const liveDemoCount = repos.filter(
        (r) => typeof r.homepage === 'string' && r.homepage.trim().length > 0
      ).length;

      const remainingRaw = reposRes.headers.get('X-RateLimit-Remaining');
      const limitRaw = reposRes.headers.get('X-RateLimit-Limit');
      const resetRaw = reposRes.headers.get('X-RateLimit-Reset');
      const remaining = remainingRaw !== null && Number.isFinite(Number(remainingRaw)) ? Number(remainingRaw) : null;
      const limit = limitRaw !== null && Number.isFinite(Number(limitRaw)) ? Number(limitRaw) : null;
      const resetAt =
        resetRaw !== null && Number.isFinite(Number(resetRaw))
          ? new Date(Number(resetRaw) * 1000).toISOString()
          : null;

      const payload: ServerGitHubPortfolioPayload = {
        user: userRaw,
        repos,
        events,
        languages: computeServerLanguageStats(repos),
        totalStars,
        totalForks,
        liveDemoCount,
        rateLimit: { remaining, limit, resetAt },
        fetchedAt: new Date().toISOString(),
      };

      githubPortfolioCache = {
        handle,
        expiresAt: now + GITHUB_PORTFOLIO_TTL_MS,
        lastManualRefreshAt: forceRefresh ? now : githubPortfolioCache?.lastManualRefreshAt ?? 0,
        data: payload,
      };

      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
      res.json(payload);
    } catch {
      const fallback =
        githubPortfolioCache && githubPortfolioCache.handle === handle
          ? { ...githubPortfolioCache.data, degraded: true }
          : buildCmsGitHubFallback(handle);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      res.json(fallback);
    }
  });

  router.get('/github/languages/:repo', async (req: Request, res: Response) => {
    const profile = getCmsProfile();
    const handle = (profile.handle || 'mahnoorkn9900121-ops').trim();
    const repo = String(req.params.repo || '').trim().slice(0, 120);
    if (!repo || !/^[a-zA-Z0-9._-]+$/.test(repo)) {
      res.json({});
      return;
    }

    const cacheKey = `${handle}:${repo}`;
    const now = Date.now();
    const cached = githubLangCache.get(cacheKey);
    if (cached && now < cached.expiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=600');
      res.json(cached.data);
      return;
    }

    try {
      const ghRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(handle)}/${encodeURIComponent(repo)}/languages`,
        {
          headers: buildGitHubHeaders(),
          signal: AbortSignal.timeout(4500),
        }
      );
      if (!ghRes.ok) {
        res.setHeader('Cache-Control', 'public, max-age=120');
        res.json(cached?.data ?? {});
        return;
      }
      const data = (await ghRes.json()) as Record<string, number>;
      githubLangCache.set(cacheKey, { expiresAt: now + GITHUB_LANG_TTL_MS, data });
      res.setHeader('Cache-Control', 'public, max-age=600');
      res.json(data);
    } catch {
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json(cached?.data ?? {});
    }
  });

  router.post('/contact', (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    const limit = checkRateLimit(`contact:${clientIp}`, 6, 15 * 60 * 1000);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Too many messages sent recently. Please wait ${limit.retryAfterSeconds}s.`,
      });
      return;
    }

    const { name, email, subject, message } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (cleanName.length < 2 || cleanName.length > 100) {
      res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
      return;
    }
    if (!validateEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (cleanSubject.length < 3 || cleanSubject.length > 150) {
      res.status(400).json({ error: 'Subject must be between 3 and 150 characters.' });
      return;
    }
    if (cleanMessage.length < 15 || cleanMessage.length > 4000) {
      res.status(400).json({
        error: 'Message must be between 15 and 4000 characters.',
      });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO contact_messages (id, name, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, cleanName, cleanEmail, cleanSubject, cleanMessage, 'unread', now);

    res.status(201).json({
      ok: true,
      id,
      createdAt: now,
    });
  });

  return router;
}

export function createAdminCmsRouter(): Router {
  const router = express.Router();
  router.use(requireAdminAuth);

  // Full CMS state for Admin editor
  router.get('/cms/all', (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      profile: getCmsProfile(),
      projects: getCmsProjects(true),
      skills: getCmsSkillCategories(),
      experience: getCmsExperience(),
      certificates: getCmsCertificates(),
      blogPosts: getCmsBlogPosts(true),
      chatbotKnowledge: getCmsChatbotKnowledge(false),
    });
  });

  router.put('/cms/profile', (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<CmsProfile> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid profile payload.' });
      return;
    }

    const current = getCmsProfile();
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim().length >= 2
        ? body.displayName.trim().slice(0, 80)
        : current.displayName;
    const roleTitle =
      typeof body.roleTitle === 'string' && body.roleTitle.trim().length >= 2
        ? body.roleTitle.trim().slice(0, 120)
        : current.roleTitle;
    const email =
      typeof body.email === 'string' && validateEmail(body.email.trim())
        ? body.email.trim()
        : current.email;

    const updated: CmsProfile = {
      displayName,
      handle:
        typeof body.handle === 'string' && body.handle.trim()
          ? body.handle.trim().slice(0, 60)
          : current.handle,
      roleTitle,
      location:
        typeof body.location === 'string'
          ? body.location.trim().slice(0, 120)
          : current.location,
      availabilityStatus:
        typeof body.availabilityStatus === 'string'
          ? body.availabilityStatus.trim().slice(0, 140)
          : current.availabilityStatus,
      email,
      githubUrl: sanitizeSafeUrl(body.githubUrl) || current.githubUrl,
      linkedinUrl: sanitizeSafeUrl(body.linkedinUrl) || current.linkedinUrl,
      heroHeadlinePrefix:
        typeof body.heroHeadlinePrefix === 'string'
          ? body.heroHeadlinePrefix.trim().slice(0, 100)
          : current.heroHeadlinePrefix,
      heroHeadlineAccent:
        typeof body.heroHeadlineAccent === 'string'
          ? body.heroHeadlineAccent.trim().slice(0, 100)
          : current.heroHeadlineAccent,
      heroHeadlineSuffix:
        typeof body.heroHeadlineSuffix === 'string'
          ? body.heroHeadlineSuffix.trim().slice(0, 100)
          : current.heroHeadlineSuffix,
      heroIntro:
        typeof body.heroIntro === 'string' && body.heroIntro.trim()
          ? body.heroIntro.trim().slice(0, 600)
          : current.heroIntro,
      heroWorkspaceImage:
        sanitizeSafeUrl(body.heroWorkspaceImage) || current.heroWorkspaceImage,
      portraitImage:
        typeof body.portraitImage === 'string'
          ? body.portraitImage.trim() === ''
            ? ''
            : sanitizeSafeUrl(body.portraitImage) || current.portraitImage || ''
          : current.portraitImage || '',
      aboutSummary:
        typeof body.aboutSummary === 'string'
          ? body.aboutSummary.trim().slice(0, 400)
          : current.aboutSummary,
      aboutParagraphs: Array.isArray(body.aboutParagraphs)
        ? sanitizeStringArray(body.aboutParagraphs, 8, 1500)
        : current.aboutParagraphs,
      careerGoals: Array.isArray(body.careerGoals)
        ? sanitizeStringArray(body.careerGoals, 8, 300)
        : current.careerGoals,
      cvSummary:
        typeof body.cvSummary === 'string'
          ? body.cvSummary.trim().slice(0, 800)
          : current.cvSummary,
      cvEducation:
        typeof body.cvEducation === 'string'
          ? body.cvEducation.trim().slice(0, 300)
          : current.cvEducation,
      cvFocusAreas: Array.isArray(body.cvFocusAreas)
        ? sanitizeStringArray(body.cvFocusAreas, 10, 200)
        : current.cvFocusAreas,
      cvLanguages: Array.isArray(body.cvLanguages)
        ? sanitizeStringArray(body.cvLanguages, 8, 100)
        : current.cvLanguages,
      seoTitle:
        typeof body.seoTitle === 'string' && body.seoTitle.trim()
          ? body.seoTitle.trim().slice(0, 120)
          : current.seoTitle,
      seoDescription:
        typeof body.seoDescription === 'string' && body.seoDescription.trim()
          ? body.seoDescription.trim().slice(0, 320)
          : current.seoDescription,
      sectionVisibility: {
        hero:
          typeof body.sectionVisibility?.hero === 'boolean'
            ? body.sectionVisibility.hero
            : current.sectionVisibility.hero,
        about:
          typeof body.sectionVisibility?.about === 'boolean'
            ? body.sectionVisibility.about
            : current.sectionVisibility.about,
        skills:
          typeof body.sectionVisibility?.skills === 'boolean'
            ? body.sectionVisibility.skills
            : current.sectionVisibility.skills,
        projects:
          typeof body.sectionVisibility?.projects === 'boolean'
            ? body.sectionVisibility.projects
            : current.sectionVisibility.projects,
        githubStats:
          typeof body.sectionVisibility?.githubStats === 'boolean'
            ? body.sectionVisibility.githubStats
            : current.sectionVisibility.githubStats,
        experience:
          typeof body.sectionVisibility?.experience === 'boolean'
            ? body.sectionVisibility.experience
            : current.sectionVisibility.experience,
        certificates:
          typeof body.sectionVisibility?.certificates === 'boolean'
            ? body.sectionVisibility.certificates
            : current.sectionVisibility.certificates,
        blog:
          typeof body.sectionVisibility?.blog === 'boolean'
            ? body.sectionVisibility.blog
            : current.sectionVisibility.blog,
        contact:
          typeof body.sectionVisibility?.contact === 'boolean'
            ? body.sectionVisibility.contact
            : current.sectionVisibility.contact,
      },
    };

    saveCmsProfile(updated);
    invalidateChatCache();
    res.json({ profile: updated });
  });

  // Projects CRUD + GitHub Sync
  router.post('/cms/projects', (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 2 || title.length > 120) {
      res.status(400).json({ error: 'Project title must be 2–120 characters.' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const repoName =
      typeof body.repoName === 'string' ? body.repoName.trim().slice(0, 100) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
    const language =
      typeof body.language === 'string' && body.language.trim()
        ? body.language.trim().slice(0, 50)
        : 'TypeScript';
    const githubUrl = sanitizeSafeUrl(body.githubUrl);
    const liveUrl = sanitizeSafeUrl(body.liveUrl);
    const imageUrl = sanitizeSafeUrl(body.imageUrl);
    const fallbackMeta = inferProjectMeta(repoName || title, language, liveUrl);
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 50)
        : fallbackMeta.category;
    const status =
      typeof body.status === 'string' && body.status.trim()
        ? body.status.trim().slice(0, 30)
        : fallbackMeta.status;
    const features = Array.isArray(body.features)
      ? sanitizeStringArray(body.features, 10, 220)
      : fallbackMeta.features;
    const challenges =
      typeof body.challenges === 'string'
        ? body.challenges.trim().slice(0, 800)
        : fallbackMeta.challenges;
    const solution =
      typeof body.solution === 'string'
        ? body.solution.trim().slice(0, 800)
        : fallbackMeta.solution;
    const learningOutcomes =
      typeof body.learningOutcomes === 'string'
        ? body.learningOutcomes.trim().slice(0, 800)
        : fallbackMeta.learningOutcomes;
    const screenshots = Array.isArray(body.screenshots)
      ? body.screenshots.map(sanitizeSafeUrl).filter(Boolean).slice(0, 6)
      : imageUrl
      ? [imageUrl]
      : [];

    const featured = body.featured ? 1 : 0;
    const visible = body.visible === false ? 0 : 1;
    const sortOrder = Math.max(0, Math.min(9999, Number(body.sortOrder) || 0));
    const source = body.source === 'github' ? 'github' : 'custom';

    db.prepare(
      `INSERT INTO cms_projects (
        id, repo_name, title, description, language, category, status,
        features_json, challenges, solution, learning_outcomes, screenshots_json,
        github_url, live_url, image_url, featured, visible, sort_order, source, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      repoName,
      title,
      description,
      language,
      category,
      status,
      JSON.stringify(features),
      challenges,
      solution,
      learningOutcomes,
      JSON.stringify(screenshots),
      githubUrl,
      liveUrl,
      imageUrl,
      featured,
      visible,
      sortOrder,
      source,
      now,
      now
    );

    invalidateChatCache();
    const created = getCmsProjects(true).find((p) => p.id === id);
    res.status(201).json({ project: created });
  });

  router.put('/cms/projects/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getCmsProjects(true).find((p) => p.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const body = req.body ?? {};
    const title =
      typeof body.title === 'string' && body.title.trim().length >= 2
        ? body.title.trim().slice(0, 120)
        : existing.title;
    const repoName =
      typeof body.repoName === 'string'
        ? body.repoName.trim().slice(0, 100)
        : existing.repoName;
    const description =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 1000)
        : existing.description;
    const language =
      typeof body.language === 'string' && body.language.trim()
        ? body.language.trim().slice(0, 50)
        : existing.language;
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 50)
        : existing.category;
    const status =
      typeof body.status === 'string' && body.status.trim()
        ? body.status.trim().slice(0, 30)
        : existing.status;
    const features = Array.isArray(body.features)
      ? sanitizeStringArray(body.features, 10, 220)
      : existing.features;
    const challenges =
      typeof body.challenges === 'string'
        ? body.challenges.trim().slice(0, 800)
        : existing.challenges;
    const solution =
      typeof body.solution === 'string' ? body.solution.trim().slice(0, 800) : existing.solution;
    const learningOutcomes =
      typeof body.learningOutcomes === 'string'
        ? body.learningOutcomes.trim().slice(0, 800)
        : existing.learningOutcomes;
    const screenshots = Array.isArray(body.screenshots)
      ? body.screenshots.map(sanitizeSafeUrl).filter(Boolean).slice(0, 6)
      : existing.screenshots;

    const githubUrl =
      body.githubUrl !== undefined ? sanitizeSafeUrl(body.githubUrl) : existing.githubUrl;
    const liveUrl =
      body.liveUrl !== undefined ? sanitizeSafeUrl(body.liveUrl) : existing.liveUrl;
    const imageUrl =
      body.imageUrl !== undefined ? sanitizeSafeUrl(body.imageUrl) : existing.imageUrl;
    const featured =
      typeof body.featured === 'boolean' ? (body.featured ? 1 : 0) : existing.featured ? 1 : 0;
    const visible =
      typeof body.visible === 'boolean' ? (body.visible ? 1 : 0) : existing.visible ? 1 : 0;
    const sortOrder =
      body.sortOrder !== undefined
        ? Math.max(0, Math.min(9999, Number(body.sortOrder) || 0))
        : existing.sortOrder;

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE cms_projects
       SET repo_name = ?, title = ?, description = ?, language = ?, category = ?, status = ?,
           features_json = ?, challenges = ?, solution = ?, learning_outcomes = ?, screenshots_json = ?,
           github_url = ?, live_url = ?, image_url = ?, featured = ?, visible = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      repoName,
      title,
      description,
      language,
      category,
      status,
      JSON.stringify(features),
      challenges,
      solution,
      learningOutcomes,
      JSON.stringify(screenshots),
      githubUrl,
      liveUrl,
      imageUrl,
      featured,
      visible,
      sortOrder,
      now,
      id
    );

    invalidateChatCache();
    const updated = getCmsProjects(true).find((p) => p.id === id);
    res.json({ project: updated });
  });

  router.delete('/cms/projects/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM cms_projects WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    invalidateChatCache();
    res.json({ ok: true });
  });

  // Manual GitHub repository sync (reads public GitHub API for current profile handle)
  router.post('/cms/github-sync', async (_req: AuthenticatedRequest, res: Response) => {
    const profile = getCmsProfile();
    const handle = profile.handle || 'mahnoorkn9900121-ops';
    try {
      const ghRes = await fetch(
        `https://api.github.com/users/${encodeURIComponent(handle)}/repos?per_page=100&sort=updated`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'mahnoor-portfolio-cms',
          },
        }
      );
      if (!ghRes.ok) {
        res.status(502).json({
          error: `GitHub API returned status ${ghRes.status}. Please try again shortly.`,
        });
        return;
      }
      const repos = (await ghRes.json()) as Array<{
        name: string;
        description: string | null;
        language: string | null;
        html_url: string;
        homepage: string | null;
        fork: boolean;
      }>;
      const nonForkRepos = repos.filter(
        (r) => !r.fork && !HIDDEN_REPO_NAMES.has(r.name.trim().toLowerCase())
      );
      const existing = getCmsProjects(true);
      const existingByRepo = new Map(
        existing.map((p) => [(p.repoName || p.title).toLowerCase(), p])
      );

      let added = 0;
      let updated = 0;
      const now = new Date().toISOString();

      nonForkRepos.forEach((repo, idx) => {
        const key = repo.name.toLowerCase();
        const current = existingByRepo.get(key);
        const liveUrl =
          sanitizeSafeUrl(repo.homepage || KNOWN_VERCEL_DEMOS[repo.name] || '');
        const language = repo.language || 'Web';
        const imageUrl = DEVELOPER_PROFILE.featuredRepoImages[repo.name] || '';
        const meta = inferProjectMeta(repo.name, language, liveUrl);

        if (!current) {
          db.prepare(
            `INSERT INTO cms_projects (
              id, repo_name, title, description, language, category, status,
              features_json, challenges, solution, learning_outcomes, screenshots_json,
              github_url, live_url, image_url, featured, visible, sort_order, source, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'github', ?, ?)`
          ).run(
            crypto.randomUUID(),
            repo.name,
            repo.name,
            (repo.description || `${repo.name} public GitHub repository.`).slice(0, 1000),
            language,
            meta.category,
            meta.status,
            JSON.stringify(meta.features),
            meta.challenges,
            meta.solution,
            meta.learningOutcomes,
            JSON.stringify(imageUrl ? [imageUrl] : []),
            sanitizeSafeUrl(repo.html_url),
            liveUrl,
            imageUrl,
            DEVELOPER_PROFILE.featuredRepoNames.includes(repo.name) ? 1 : 0,
            idx + 10,
            now,
            now
          );
          added++;
        } else {
          db.prepare(
            `UPDATE cms_projects
             SET github_url = COALESCE(NULLIF(github_url, ''), ?),
                 live_url = COALESCE(NULLIF(live_url, ''), ?),
                 image_url = COALESCE(NULLIF(image_url, ''), ?),
                 language = COALESCE(NULLIF(language, ''), ?),
                 updated_at = ?
             WHERE id = ?`
          ).run(
            sanitizeSafeUrl(repo.html_url),
            liveUrl,
            imageUrl,
            language,
            now,
            current.id
          );
          updated++;
        }
      });

      invalidateChatCache();
      res.json({
        ok: true,
        added,
        updated,
        totalFetched: nonForkRepos.length,
        projects: getCmsProjects(true),
      });
    } catch {
      res.status(502).json({ error: 'Unable to connect to GitHub API right now.' });
    }
  });

  // Skills Categories CRUD
  router.put('/cms/skills', (req: AuthenticatedRequest, res: Response) => {
    const categories = req.body?.categories;
    if (!Array.isArray(categories) || categories.length === 0) {
      res.status(400).json({ error: 'At least one skill category is required.' });
      return;
    }

    const cleanIcon = (raw: unknown) =>
      typeof raw === 'string' ? raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) : '';

    const sanitized: CmsSkillCategory[] = [];
    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i];
      if (!cat || typeof cat.title !== 'string' || !cat.title.trim()) continue;
      const cleanId =
        typeof cat.id === 'string' && cat.id.trim()
          ? cat.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
          : `cat-${i + 1}`;
      const items = Array.isArray(cat.items)
        ? cat.items
            .filter(
              (
                item: unknown
              ): item is {
                name: string;
                detail?: string;
                bullets?: string[];
                level?: number;
                showProficiency?: boolean;
                icon?: string;
              } =>
                Boolean(item) &&
                typeof (item as { name?: unknown }).name === 'string' &&
                (item as { name: string }).name.trim().length > 0
            )
            .map(
              (item: {
                name: string;
                detail?: string;
                bullets?: string[];
                level?: number;
                showProficiency?: boolean;
                icon?: string;
              }) => {
                const rawLevel = Number(item.level) || 0;
                const clamped = rawLevel <= 0 ? 0 : Math.max(10, Math.min(100, rawLevel));
                const bullets = Array.isArray(item.bullets)
                  ? item.bullets
                      .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
                      .map((b) => b.trim().slice(0, 140))
                      .slice(0, 4)
                  : undefined;
                return {
                  name: item.name.trim().slice(0, 80),
                  detail: typeof item.detail === 'string' ? item.detail.trim().slice(0, 200) : '',
                  ...(bullets && bullets.length > 0 ? { bullets } : {}),
                  level: clamped,
                  showProficiency:
                    typeof item.showProficiency === 'boolean'
                      ? item.showProficiency
                      : clamped > 0,
                  icon: cleanIcon(item.icon),
                };
              }
            )
        : [];
      sanitized.push({
        id: cleanId || `cat-${i + 1}`,
        title: cat.title.trim().slice(0, 100),
        summary: typeof cat.summary === 'string' ? cat.summary.trim().slice(0, 300) : '',
        icon: cleanIcon(cat.icon),
        sortOrder: i,
        items,
      });
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('DELETE FROM cms_skill_categories').run();
      const stmt = db.prepare(
        'INSERT INTO cms_skill_categories (id, title, summary, icon, items_json, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
      );
      for (const cat of sanitized) {
        stmt.run(
          cat.id,
          cat.title,
          cat.summary,
          cat.icon ?? '',
          JSON.stringify(cat.items),
          cat.sortOrder
        );
      }
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'Failed to save skills.' });
      return;
    }

    invalidateChatCache();
    res.json({ skills: getCmsSkillCategories() });
  });

  // Experience & Education CRUD
  router.post('/cms/experience', (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const period = typeof body.period === 'string' ? body.period.trim() : '';
    const organization =
      typeof body.organization === 'string' ? body.organization.trim() : '';
    if (!title || !period || !organization) {
      res.status(400).json({ error: 'Period, title, and organization are required.' });
      return;
    }

    const validCats = ['Education', 'Focus Area', 'Milestone', 'Experience'];
    const category = validCats.includes(body.category) ? body.category : 'Milestone';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
    const highlights = sanitizeStringArray(body.highlights, 10, 300);
    const sortOrder = Math.max(0, Math.min(999, Number(body.sortOrder) || 0));
    const id = crypto.randomUUID();

    db.prepare(
      'INSERT INTO cms_experience (id, period, category, title, organization, description, highlights_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      period.slice(0, 60),
      category,
      title.slice(0, 150),
      organization.slice(0, 150),
      description,
      JSON.stringify(highlights),
      sortOrder
    );

    invalidateChatCache();
    const created = getCmsExperience().find((e) => e.id === id);
    res.status(201).json({ entry: created });
  });

  router.put('/cms/experience/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getCmsExperience().find((e) => e.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Experience entry not found.' });
      return;
    }

    const body = req.body ?? {};
    const validCats = ['Education', 'Focus Area', 'Milestone', 'Experience'];
    const period =
      typeof body.period === 'string' && body.period.trim()
        ? body.period.trim().slice(0, 60)
        : existing.period;
    const category = validCats.includes(body.category) ? body.category : existing.category;
    const title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 150)
        : existing.title;
    const organization =
      typeof body.organization === 'string' && body.organization.trim()
        ? body.organization.trim().slice(0, 150)
        : existing.organization;
    const description =
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 1000)
        : existing.description;
    const highlights = Array.isArray(body.highlights)
      ? sanitizeStringArray(body.highlights, 10, 300)
      : existing.highlights;
    const sortOrder =
      body.sortOrder !== undefined
        ? Math.max(0, Math.min(999, Number(body.sortOrder) || 0))
        : existing.sortOrder;

    db.prepare(
      'UPDATE cms_experience SET period = ?, category = ?, title = ?, organization = ?, description = ?, highlights_json = ?, sort_order = ? WHERE id = ?'
    ).run(
      period,
      category,
      title,
      organization,
      description,
      JSON.stringify(highlights),
      sortOrder,
      id
    );

    invalidateChatCache();
    const updated = getCmsExperience().find((e) => e.id === id);
    res.json({ entry: updated });
  });

  router.delete('/cms/experience/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM cms_experience WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Experience entry not found.' });
      return;
    }
    invalidateChatCache();
    res.json({ ok: true });
  });

  // Certificates & Achievements CRUD
  router.post('/cms/certificates', (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const issuer = typeof body.issuer === 'string' ? body.issuer.trim() : '';
    if (title.length < 2 || issuer.length < 2) {
      res.status(400).json({ error: 'Certificate title and issuing organization are required.' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO cms_certificates (
        id, title, issuer, date, credential_id, verify_url, image_url, category, description, featured, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      title.slice(0, 150),
      issuer.slice(0, 120),
      typeof body.date === 'string' ? body.date.trim().slice(0, 40) : '',
      typeof body.credentialId === 'string' ? body.credentialId.trim().slice(0, 120) : '',
      sanitizeSafeUrl(body.verifyUrl),
      sanitizeSafeUrl(body.imageUrl),
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : 'AI & Python',
      typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '',
      body.featured ? 1 : 0,
      Math.max(0, Math.min(999, Number(body.sortOrder) || 0)),
      now
    );

    invalidateChatCache();
    const created = getCmsCertificates().find((c) => c.id === id);
    res.status(201).json({ certificate: created });
  });

  router.put('/cms/certificates/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getCmsCertificates().find((c) => c.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    const body = req.body ?? {};
    db.prepare(
      `UPDATE cms_certificates
       SET title = ?, issuer = ?, date = ?, credential_id = ?, verify_url = ?, image_url = ?,
           category = ?, description = ?, featured = ?, sort_order = ?
       WHERE id = ?`
    ).run(
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 150)
        : existing.title,
      typeof body.issuer === 'string' && body.issuer.trim()
        ? body.issuer.trim().slice(0, 120)
        : existing.issuer,
      typeof body.date === 'string' ? body.date.trim().slice(0, 40) : existing.date,
      typeof body.credentialId === 'string'
        ? body.credentialId.trim().slice(0, 120)
        : existing.credentialId,
      body.verifyUrl !== undefined ? sanitizeSafeUrl(body.verifyUrl) : existing.verifyUrl,
      body.imageUrl !== undefined ? sanitizeSafeUrl(body.imageUrl) : existing.imageUrl,
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : existing.category,
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 600)
        : existing.description,
      typeof body.featured === 'boolean' ? (body.featured ? 1 : 0) : existing.featured ? 1 : 0,
      body.sortOrder !== undefined
        ? Math.max(0, Math.min(999, Number(body.sortOrder) || 0))
        : existing.sortOrder,
      id
    );

    invalidateChatCache();
    const updated = getCmsCertificates().find((c) => c.id === id);
    res.json({ certificate: updated });
  });

  router.delete('/cms/certificates/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM cms_certificates WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    invalidateChatCache();
    res.json({ ok: true });
  });

  // Blog / Technical Knowledge CRUD
  router.post('/cms/blog', (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (title.length < 3 || content.length < 20) {
      res.status(400).json({ error: 'Article title and body content are required.' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const baseSlug = slugifyTitle(typeof body.slug === 'string' && body.slug.trim() ? body.slug : title);
    const existingSlug = db
      .prepare('SELECT id FROM cms_blog_posts WHERE slug = ?')
      .get(baseSlug) as { id: string } | undefined;
    const slug = existingSlug ? `${baseSlug}-${id.slice(0, 6)}` : baseSlug;

    const wordCount = content.split(/\s+/).filter(Boolean).length;
    const readingTimeMinutes = Math.max(
      1,
      Math.min(45, Number(body.readingTimeMinutes) || Math.ceil(wordCount / 180))
    );

    db.prepare(
      `INSERT INTO cms_blog_posts (
        id, slug, title, category, excerpt, content, tags_json, code_snippet, code_language,
        reading_time_minutes, published, featured, cover_image, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      title.slice(0, 160),
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : 'Python & AI',
      typeof body.excerpt === 'string' && body.excerpt.trim()
        ? body.excerpt.trim().slice(0, 400)
        : content.slice(0, 220),
      content.slice(0, 15000),
      JSON.stringify(sanitizeStringArray(body.tags, 10, 40)),
      typeof body.codeSnippet === 'string' ? body.codeSnippet.slice(0, 6000) : '',
      typeof body.codeLanguage === 'string' && body.codeLanguage.trim()
        ? body.codeLanguage.trim().slice(0, 30)
        : 'python',
      readingTimeMinutes,
      body.published === false ? 0 : 1,
      body.featured ? 1 : 0,
      sanitizeSafeUrl(body.coverImage),
      now,
      now
    );

    invalidateChatCache();
    const created = getCmsBlogPosts(true).find((b) => b.id === id);
    res.status(201).json({ post: created });
  });

  router.put('/cms/blog/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getCmsBlogPosts(true).find((b) => b.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }

    const body = req.body ?? {};
    const title =
      typeof body.title === 'string' && body.title.trim().length >= 3
        ? body.title.trim().slice(0, 160)
        : existing.title;
    const content =
      typeof body.content === 'string' && body.content.trim().length >= 20
        ? body.content.trim().slice(0, 15000)
        : existing.content;
    const readingTimeMinutes =
      body.readingTimeMinutes !== undefined
        ? Math.max(1, Math.min(45, Number(body.readingTimeMinutes) || existing.readingTimeMinutes))
        : existing.readingTimeMinutes;

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE cms_blog_posts
       SET title = ?, category = ?, excerpt = ?, content = ?, tags_json = ?,
           code_snippet = ?, code_language = ?, reading_time_minutes = ?,
           published = ?, featured = ?, cover_image = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : existing.category,
      typeof body.excerpt === 'string' ? body.excerpt.trim().slice(0, 400) : existing.excerpt,
      content,
      JSON.stringify(
        Array.isArray(body.tags) ? sanitizeStringArray(body.tags, 10, 40) : existing.tags
      ),
      typeof body.codeSnippet === 'string'
        ? body.codeSnippet.slice(0, 6000)
        : existing.codeSnippet,
      typeof body.codeLanguage === 'string' && body.codeLanguage.trim()
        ? body.codeLanguage.trim().slice(0, 30)
        : existing.codeLanguage,
      readingTimeMinutes,
      typeof body.published === 'boolean' ? (body.published ? 1 : 0) : existing.published ? 1 : 0,
      typeof body.featured === 'boolean' ? (body.featured ? 1 : 0) : existing.featured ? 1 : 0,
      body.coverImage !== undefined ? sanitizeSafeUrl(body.coverImage) : existing.coverImage,
      now,
      id
    );

    invalidateChatCache();
    const updated = getCmsBlogPosts(true).find((b) => b.id === id);
    res.json({ post: updated });
  });

  router.delete('/cms/blog/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM cms_blog_posts WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    invalidateChatCache();
    res.json({ ok: true });
  });

  // Chatbot Knowledge Base CRUD + Live Tester
  router.post('/cms/chatbot-knowledge', (req: AuthenticatedRequest, res: Response) => {
    const body = req.body ?? {};
    const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (topic.length < 2 || content.length < 10) {
      res.status(400).json({ error: 'Knowledge topic and content are required.' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO cms_chatbot_knowledge (id, topic, category, content, tags_json, enabled, priority, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      topic.slice(0, 120),
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 50)
        : 'General',
      content.slice(0, 2000),
      JSON.stringify(sanitizeStringArray(body.tags, 12, 40)),
      body.enabled === false ? 0 : 1,
      Math.max(1, Math.min(10, Number(body.priority) || 5)),
      now
    );

    invalidateChatCache();
    const created = getCmsChatbotKnowledge(false).find((k) => k.id === id);
    res.status(201).json({ entry: created });
  });

  router.put('/cms/chatbot-knowledge/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getCmsChatbotKnowledge(false).find((k) => k.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Knowledge entry not found.' });
      return;
    }
    const body = req.body ?? {};
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE cms_chatbot_knowledge
       SET topic = ?, category = ?, content = ?, tags_json = ?, enabled = ?, priority = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      typeof body.topic === 'string' && body.topic.trim()
        ? body.topic.trim().slice(0, 120)
        : existing.topic,
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 50)
        : existing.category,
      typeof body.content === 'string' && body.content.trim()
        ? body.content.trim().slice(0, 2000)
        : existing.content,
      JSON.stringify(
        Array.isArray(body.tags) ? sanitizeStringArray(body.tags, 12, 40) : existing.tags
      ),
      typeof body.enabled === 'boolean' ? (body.enabled ? 1 : 0) : existing.enabled ? 1 : 0,
      body.priority !== undefined
        ? Math.max(1, Math.min(10, Number(body.priority) || existing.priority))
        : existing.priority,
      now,
      id
    );

    invalidateChatCache();
    const updated = getCmsChatbotKnowledge(false).find((k) => k.id === id);
    res.json({ entry: updated });
  });

  router.delete('/cms/chatbot-knowledge/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM cms_chatbot_knowledge WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Knowledge entry not found.' });
      return;
    }
    invalidateChatCache();
    res.json({ ok: true });
  });

  router.post('/cms/chatbot-test', async (req: AuthenticatedRequest, res: Response) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Enter a test prompt for the AI assistant.' });
      return;
    }
    try {
      const result = await generateGroundedChatReply(prompt.slice(0, 1000), []);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Chatbot test failed.';
      res.status(500).json({ error: msg });
    }
  });

  // Safe image upload with magic-byte verification, path confinement & Media Library registration
  router.post('/uploads', (req: AuthenticatedRequest, res: Response) => {
    const { dataUrl, originalName, category, altText } = req.body ?? {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Valid base64 image data URL is required.' });
      return;
    }

    const commaIndex = dataUrl.indexOf(',');
    if (commaIndex === -1) {
      res.status(400).json({ error: 'Malformed image payload.' });
      return;
    }
    const base64Part = dataUrl.slice(commaIndex + 1);
    const buf = Buffer.from(base64Part, 'base64');
    if (buf.length === 0 || buf.length > 2.5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be non-empty and under 2.5 MB.' });
      return;
    }

    const ext = detectImageType(buf);
    if (!ext) {
      res.status(400).json({
        error: 'Unsupported image format. Upload PNG, JPEG, WEBP, or GIF.',
      });
      return;
    }

    const id = crypto.randomUUID();
    const filename = `${id}.${ext}`;
    const resolvedTarget = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(resolvedTarget, buf);
    const url = `/uploads/${filename}`;
    const now = new Date().toISOString();
    const mimeType =
      ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;

    db.prepare(
      `INSERT INTO media_assets (id, filename, url, original_name, category, alt_text, size_bytes, mime_type, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      filename,
      url,
      typeof originalName === 'string' ? originalName.trim().slice(0, 120) : filename,
      typeof category === 'string' && category.trim() ? category.trim().slice(0, 50) : 'General',
      typeof altText === 'string' ? altText.trim().slice(0, 200) : '',
      buf.length,
      mimeType,
      now
    );

    const asset = getMediaAssets().find((m) => m.id === id);
    res.status(201).json({ url, asset });
  });

  router.get('/media', (_req: AuthenticatedRequest, res: Response) => {
    // Sync any pre-existing files in UPLOADS_DIR missing from media_assets
    const tracked = new Set(getMediaAssets().map((m) => m.filename));
    try {
      const files = fs.readdirSync(UPLOADS_DIR);
      const now = new Date().toISOString();
      for (const file of files) {
        if (!tracked.has(file) && /\.(png|jpe?g|webp|gif)$/i.test(file)) {
          const resolved = path.resolve(UPLOADS_DIR, file);
          if (resolved.startsWith(UPLOADS_DIR + path.sep)) {
            const stat = fs.statSync(resolved);
            db.prepare(
              `INSERT INTO media_assets (id, filename, url, original_name, category, alt_text, size_bytes, mime_type, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
              crypto.randomUUID(),
              file,
              `/uploads/${file}`,
              file,
              'Portfolio Upload',
              '',
              stat.size,
              'image/jpeg',
              now
            );
          }
        }
      }
    } catch {
      // Ignore directory sync error
    }
    res.json({ assets: getMediaAssets() });
  });

  router.patch('/media/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getMediaAssets().find((m) => m.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const body = req.body ?? {};
    db.prepare('UPDATE media_assets SET category = ?, alt_text = ? WHERE id = ?').run(
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 50)
        : existing.category,
      typeof body.altText === 'string' ? body.altText.trim().slice(0, 200) : existing.altText,
      id
    );
    res.json({ asset: getMediaAssets().find((m) => m.id === id) });
  });

  router.delete('/media/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const existing = getMediaAssets().find((m) => m.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Media asset not found.' });
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, path.basename(existing.filename));
    if (targetPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  // Private Contact Messages Inbox
  router.get('/messages', (req: AuthenticatedRequest, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    const clauses: string[] = [];
    const params: string[] = [];
    if (status === 'unread' || status === 'read' || status === 'archived') {
      clauses.push('status = ?');
      params.push(status);
    }
    if (search) {
      clauses.push(
        '(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(message) LIKE ?)'
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM contact_messages ${where} ORDER BY created_at DESC LIMIT 300`)
      .all(...params) as Array<Record<string, unknown>>;

    const messages: ContactMessage[] = rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      subject: String(row.subject),
      message: String(row.message),
      status: String(row.status) as ContactMessageStatus,
      createdAt: String(row.created_at),
      readAt: row.read_at ? String(row.read_at) : null,
    }));

    const countsRow = db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status = 'unread' THEN 1 ELSE 0 END) AS unread,
                SUM(CASE WHEN status = 'read' THEN 1 ELSE 0 END) AS readCount,
                SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived
         FROM contact_messages`
      )
      .get() as Record<string, number | null>;

    res.json({
      messages,
      counts: {
        total: Number(countsRow.total ?? 0),
        unread: Number(countsRow.unread ?? 0),
        read: Number(countsRow.readCount ?? 0),
        archived: Number(countsRow.archived ?? 0),
      },
    });
  });

  router.patch('/messages/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const status = req.body?.status;
    if (status !== 'unread' && status !== 'read' && status !== 'archived') {
      res.status(400).json({ error: 'Invalid message status.' });
      return;
    }

    const readAt = status === 'read' ? new Date().toISOString() : null;
    const result = db
      .prepare('UPDATE contact_messages SET status = ?, read_at = COALESCE(?, read_at) WHERE id = ?')
      .run(status, readAt, id);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }

    if (status === 'unread') {
      db.prepare('UPDATE contact_messages SET read_at = NULL WHERE id = ?').run(id);
    }

    const updated = db
      .prepare('SELECT * FROM contact_messages WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({
      message: {
        id: String(updated.id),
        name: String(updated.name),
        email: String(updated.email),
        subject: String(updated.subject),
        message: String(updated.message),
        status: String(updated.status) as ContactMessageStatus,
        createdAt: String(updated.created_at),
        readAt: updated.read_at ? String(updated.read_at) : null,
      },
    });
  });

  router.delete('/messages/:id', (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Site & Privacy Settings
  router.get('/settings', (_req: AuthenticatedRequest, res: Response) => {
    res.json({ settings: getSiteSettings() });
  });

  router.put(
    '/settings',
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const current = getSiteSettings();
      const body = req.body as Partial<SiteAdminSettings> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid settings payload.' });
        return;
      }

      const nextSettings: SiteAdminSettings = {
        siteName:
          typeof body.siteName === 'string' && body.siteName.trim()
            ? body.siteName.trim().slice(0, 80)
            : current.siteName,
        analyticsEnabled:
          typeof body.analyticsEnabled === 'boolean'
            ? body.analyticsEnabled
            : current.analyticsEnabled,
        respectDnt:
          typeof body.respectDnt === 'boolean' ? body.respectDnt : current.respectDnt,
        consentRequired:
          typeof body.consentRequired === 'boolean'
            ? body.consentRequired
            : current.consentRequired,
        consentBannerText:
          typeof body.consentBannerText === 'string' && body.consentBannerText.trim()
            ? body.consentBannerText.trim().slice(0, 400)
            : current.consentBannerText,
        dataRetentionDays:
          body.dataRetentionDays !== undefined
            ? Math.max(7, Math.min(3650, Math.round(Number(body.dataRetentionDays) || 180)))
            : current.dataRetentionDays,
        emailNotificationsEnabled:
          typeof body.emailNotificationsEnabled === 'boolean'
            ? body.emailNotificationsEnabled
            : current.emailNotificationsEnabled,
        inactivityTimeoutMinutes:
          body.inactivityTimeoutMinutes !== undefined
            ? Math.max(
                5,
                Math.min(240, Math.round(Number(body.inactivityTimeoutMinutes) || 30))
              )
            : current.inactivityTimeoutMinutes,
        updatedAt: new Date().toISOString(),
      };

      res.json({ settings: saveSiteSettings(nextSettings) });
    }
  );

  // Full JSON Backup & Restore (Super Admin only)
  router.get(
    '/backup',
    requireRole(['super_admin']),
    (_req: AuthenticatedRequest, res: Response) => {
      const payload = {
        exportedAt: new Date().toISOString(),
        version: 2,
        profile: getCmsProfile(),
        projects: getCmsProjects(true),
        skills: getCmsSkillCategories(),
        experience: getCmsExperience(),
        certificates: getCmsCertificates(),
        blogPosts: getCmsBlogPosts(true),
        chatbotKnowledge: getCmsChatbotKnowledge(false),
        settings: getSiteSettings(),
      };
      const filename = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(JSON.stringify(payload, null, 2));
    }
  );

  router.post(
    '/restore',
    requireRole(['super_admin']),
    (req: AuthenticatedRequest, res: Response) => {
      const data = req.body;
      if (!data || typeof data !== 'object' || !data.profile) {
        res.status(400).json({ error: 'Invalid portfolio backup file format.' });
        return;
      }

      try {
        db.exec('BEGIN IMMEDIATE');
        saveCmsProfile({ ...getCmsProfile(), ...data.profile });

        if (Array.isArray(data.projects)) {
          db.prepare('DELETE FROM cms_projects').run();
          const stmt = db.prepare(
            `INSERT INTO cms_projects (
              id, repo_name, title, description, language, category, status,
              features_json, challenges, solution, learning_outcomes, screenshots_json,
              github_url, live_url, image_url, featured, visible, sort_order, source, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );
          for (const p of data.projects as CmsProject[]) {
            if (!p || !p.title) continue;
            stmt.run(
              p.id || crypto.randomUUID(),
              String(p.repoName || ''),
              String(p.title),
              String(p.description || ''),
              String(p.language || 'TypeScript'),
              String(p.category || 'Web Applications'),
              String(p.status || 'Completed'),
              JSON.stringify(Array.isArray(p.features) ? p.features : []),
              String(p.challenges || ''),
              String(p.solution || ''),
              String(p.learningOutcomes || ''),
              JSON.stringify(Array.isArray(p.screenshots) ? p.screenshots : []),
              sanitizeSafeUrl(p.githubUrl),
              sanitizeSafeUrl(p.liveUrl),
              sanitizeSafeUrl(p.imageUrl),
              p.featured ? 1 : 0,
              p.visible === false ? 0 : 1,
              Number(p.sortOrder) || 0,
              p.source === 'github' ? 'github' : 'custom',
              p.createdAt || new Date().toISOString(),
              new Date().toISOString()
            );
          }
        }

        if (Array.isArray(data.skills)) {
          db.prepare('DELETE FROM cms_skill_categories').run();
          const stmt = db.prepare(
            'INSERT INTO cms_skill_categories (id, title, summary, icon, items_json, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
          );
          (data.skills as CmsSkillCategory[]).forEach((cat, idx) => {
            if (!cat || !cat.title) return;
            stmt.run(
              cat.id || `cat-${idx}`,
              String(cat.title),
              String(cat.summary || ''),
              String(cat.icon || ''),
              JSON.stringify(Array.isArray(cat.items) ? cat.items : []),
              Number(cat.sortOrder) || idx
            );
          });
        }

        if (Array.isArray(data.experience)) {
          db.prepare('DELETE FROM cms_experience').run();
          const stmt = db.prepare(
            'INSERT INTO cms_experience (id, period, category, title, organization, description, highlights_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          );
          (data.experience as CmsExperienceEntry[]).forEach((entry, idx) => {
            if (!entry || !entry.title) return;
            stmt.run(
              entry.id || crypto.randomUUID(),
              String(entry.period || ''),
              String(entry.category || 'Milestone'),
              String(entry.title),
              String(entry.organization || ''),
              String(entry.description || ''),
              JSON.stringify(Array.isArray(entry.highlights) ? entry.highlights : []),
              Number(entry.sortOrder) || idx
            );
          });
        }

        if (Array.isArray(data.certificates)) {
          db.prepare('DELETE FROM cms_certificates').run();
          const stmt = db.prepare(
            `INSERT INTO cms_certificates (
              id, title, issuer, date, credential_id, verify_url, image_url, category, description, featured, sort_order, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );
          for (const c of data.certificates as CmsCertificate[]) {
            if (!c || !c.title) continue;
            stmt.run(
              c.id || crypto.randomUUID(),
              String(c.title),
              String(c.issuer || ''),
              String(c.date || ''),
              String(c.credentialId || ''),
              sanitizeSafeUrl(c.verifyUrl),
              sanitizeSafeUrl(c.imageUrl),
              String(c.category || 'AI & Python'),
              String(c.description || ''),
              c.featured ? 1 : 0,
              Number(c.sortOrder) || 0,
              c.createdAt || new Date().toISOString()
            );
          }
        }

        if (Array.isArray(data.blogPosts)) {
          db.prepare('DELETE FROM cms_blog_posts').run();
          const stmt = db.prepare(
            `INSERT INTO cms_blog_posts (
              id, slug, title, category, excerpt, content, tags_json, code_snippet, code_language,
              reading_time_minutes, published, featured, cover_image, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );
          for (const b of data.blogPosts as CmsBlogPost[]) {
            if (!b || !b.title) continue;
            stmt.run(
              b.id || crypto.randomUUID(),
              String(b.slug || slugifyTitle(b.title)),
              String(b.title),
              String(b.category || 'Python & AI'),
              String(b.excerpt || ''),
              String(b.content || ''),
              JSON.stringify(Array.isArray(b.tags) ? b.tags : []),
              String(b.codeSnippet || ''),
              String(b.codeLanguage || 'python'),
              Number(b.readingTimeMinutes) || 4,
              b.published === false ? 0 : 1,
              b.featured ? 1 : 0,
              sanitizeSafeUrl(b.coverImage),
              b.createdAt || new Date().toISOString(),
              b.updatedAt || new Date().toISOString()
            );
          }
        }

        if (Array.isArray(data.chatbotKnowledge)) {
          db.prepare('DELETE FROM cms_chatbot_knowledge').run();
          const stmt = db.prepare(
            `INSERT INTO cms_chatbot_knowledge (id, topic, category, content, tags_json, enabled, priority, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          );
          for (const k of data.chatbotKnowledge as CmsChatbotKnowledge[]) {
            if (!k || !k.topic) continue;
            stmt.run(
              k.id || crypto.randomUUID(),
              String(k.topic),
              String(k.category || 'General'),
              String(k.content || ''),
              JSON.stringify(Array.isArray(k.tags) ? k.tags : []),
              k.enabled === false ? 0 : 1,
              Number(k.priority) || 5,
              k.updatedAt || new Date().toISOString()
            );
          }
        }

        if (data.settings && typeof data.settings === 'object') {
          saveSiteSettings({ ...getSiteSettings(), ...data.settings });
        }

        db.exec('COMMIT');
        invalidateChatCache();
        res.json({ ok: true });
      } catch {
        db.exec('ROLLBACK');
        res.status(500).json({ error: 'Failed to restore portfolio backup.' });
      }
    }
  );

  return router;
}
