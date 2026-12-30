import { HIDDEN_REPO_NAMES } from '../data/profile';
import type {
  GitHubErrorInfo,
  GitHubEvent,
  GitHubPortfolioData,
  GitHubRateLimitInfo,
  GitHubRepo,
  GitHubUser,
  LanguageStat,
} from '../types/github';

export const GITHUB_USERNAME = 'mahnoorkn9900121-ops';
const GITHUB_API_BASE = 'https://api.github.com';

const LANGUAGE_COLORS: Record<string, string> = {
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

let inMemoryPromise: Promise<GitHubPortfolioData> | null = null;
const repoLanguageCache = new Map<string, Record<string, number>>();

function parseRateLimit(headers: Headers): GitHubRateLimitInfo {
  const remainingRaw = headers.get('X-RateLimit-Remaining');
  const limitRaw = headers.get('X-RateLimit-Limit');
  const resetRaw = headers.get('X-RateLimit-Reset');

  const remaining = remainingRaw !== null ? Number(remainingRaw) : null;
  const limit = limitRaw !== null ? Number(limitRaw) : null;
  const resetAt = resetRaw !== null ? new Date(Number(resetRaw) * 1000) : null;

  return {
    remaining: Number.isFinite(remaining) ? remaining : null,
    limit: Number.isFinite(limit) ? limit : null,
    resetAt: resetAt && !Number.isNaN(resetAt.getTime()) ? resetAt : null,
  };
}

export class GitHubApiError extends Error {
  info: GitHubErrorInfo;

  constructor(info: GitHubErrorInfo) {
    super(info.message);
    this.name = 'GitHubApiError';
    this.info = info;
  }
}

async function fetchGitHubJson<T>(
  path: string,
  signal?: AbortSignal
): Promise<{ data: T; rateLimit: GitHubRateLimitInfo }> {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    signal,
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  const rateLimit = parseRateLimit(response.headers);

  if (!response.ok) {
    const isRateLimited =
      response.status === 403 ||
      response.status === 429 ||
      rateLimit.remaining === 0;

    let apiMessage = `GitHub API responded with status ${response.status}.`;
    try {
      const errBody = (await response.json()) as { message?: string };
      if (errBody?.message) {
        apiMessage = errBody.message;
      }
    } catch {
      // Ignore JSON parsing failure on error body
    }

    if (isRateLimited) {
      const resetText = rateLimit.resetAt
        ? ` Rate limit resets at ${rateLimit.resetAt.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}.`
        : '';
      throw new GitHubApiError({
        message: `GitHub public API rate limit reached.${resetText}`,
        isRateLimited: true,
        resetAt: rateLimit.resetAt,
        statusCode: response.status,
      });
    }

    throw new GitHubApiError({
      message: apiMessage,
      isRateLimited: false,
      resetAt: rateLimit.resetAt,
      statusCode: response.status,
    });
  }

  const data = (await response.json()) as T;
  return { data, rateLimit };
}

export function computeLanguageStats(repos: GitHubRepo[]): LanguageStat[] {
  const counts = new Map<string, number>();
  let categorizedTotal = 0;

  for (const repo of repos) {
    if (repo.language) {
      counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
      categorizedTotal += 1;
    }
  }

  if (categorizedTotal === 0) {
    return [];
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([language, count]) => ({
      language,
      count,
      percentage: Math.round((count / categorizedTotal) * 1000) / 10,
      color: LANGUAGE_COLORS[language] ?? LANGUAGE_COLORS.Other,
    }));
}

export async function fetchGitHubPortfolio(
  options: { forceRefresh?: boolean; signal?: AbortSignal } = {}
): Promise<GitHubPortfolioData> {
  if (inMemoryPromise && !options.forceRefresh) {
    return inMemoryPromise;
  }

  const request = (async () => {
    try {
      const apiUrl = options.forceRefresh
        ? '/api/github/portfolio?refresh=1'
        : '/api/github/portfolio';
      const backendRes = await fetch(apiUrl, { signal: options.signal });
      if (backendRes.ok) {
        const raw = (await backendRes.json()) as Omit<GitHubPortfolioData, 'rateLimit'> & {
          rateLimit?: {
            remaining: number | null;
            limit: number | null;
            resetAt: string | Date | null;
          };
        };
        const resetAtRaw = raw.rateLimit?.resetAt;
        const parsedReset =
          resetAtRaw instanceof Date
            ? resetAtRaw
            : typeof resetAtRaw === 'string' && resetAtRaw
            ? new Date(resetAtRaw)
            : null;
        return {
          ...raw,
          repos: (Array.isArray(raw.repos) ? raw.repos : []).filter(
            (r) => !HIDDEN_REPO_NAMES.has(r.name.trim().toLowerCase())
          ),
          rateLimit: {
            remaining: raw.rateLimit?.remaining ?? null,
            limit: raw.rateLimit?.limit ?? null,
            resetAt: parsedReset && !Number.isNaN(parsedReset.getTime()) ? parsedReset : null,
          },
        };
      }
      if (backendRes.status !== 404) {
        throw new Error(`Portfolio GitHub cache returned ${backendRes.status}`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
    }

    const [userResult, reposResult] = await Promise.all([
      fetchGitHubJson<GitHubUser>(`/users/${GITHUB_USERNAME}`, options.signal),
      fetchGitHubJson<GitHubRepo[]>(
        `/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`,
        options.signal
      ),
    ]);

    let events: GitHubEvent[] = [];
    try {
      const eventsResult = await fetchGitHubJson<GitHubEvent[]>(
        `/users/${GITHUB_USERNAME}/events/public?per_page=30`,
        options.signal
      );
      events = Array.isArray(eventsResult.data) ? eventsResult.data : [];
    } catch {
      events = [];
    }

    const repos = (Array.isArray(reposResult.data) ? reposResult.data : []).filter(
      (r) => !HIDDEN_REPO_NAMES.has(r.name.trim().toLowerCase())
    );
    const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    const totalForks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);
    const liveDemoCount = repos.filter(
      (r) => typeof r.homepage === 'string' && r.homepage.trim().length > 0
    ).length;

    return {
      user: userResult.data,
      repos,
      events,
      languages: computeLanguageStats(repos),
      totalStars,
      totalForks,
      liveDemoCount,
      rateLimit: reposResult.rateLimit,
      fetchedAt: new Date().toISOString(),
    };
  })();

  inMemoryPromise = request;

  try {
    return await request;
  } catch (err) {
    inMemoryPromise = null;
    throw err;
  }
}

export async function fetchRepoLanguages(
  repoName: string,
  signal?: AbortSignal
): Promise<Record<string, number>> {
  const cached = repoLanguageCache.get(repoName);
  if (cached) {
    return cached;
  }

  try {
    const res = await fetch(
      `/api/github/languages/${encodeURIComponent(repoName)}`,
      { signal }
    );
    if (res.ok) {
      const data = (await res.json()) as Record<string, number>;
      repoLanguageCache.set(repoName, data);
      return data;
    }
    if (res.status !== 404) {
      return {};
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
  }

  const { data } = await fetchGitHubJson<Record<string, number>>(
    `/repos/${GITHUB_USERNAME}/${encodeURIComponent(repoName)}/languages`,
    signal
  );
  repoLanguageCache.set(repoName, data);
  return data;
}
