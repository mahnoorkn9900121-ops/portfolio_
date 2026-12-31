import type {
  AdminAuthStatus,
  AdminUser,
  AnalyticsDashboardResponse,
  ContactMessage,
  ContactMessageStatus,
  LoginAuditEntry,
  MediaAsset,
  SiteAdminSettings,
} from '../types/admin';
import type {
  CmsBlogPost,
  CmsCertificate,
  CmsChatbotKnowledge,
  CmsExperienceEntry,
  CmsProfile,
  CmsProject,
  CmsSkillCategory,
  PublicPortfolioPayload,
} from '../types/cms';

let inMemoryCsrfToken: string | null = null;

export function setAdminCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export function getAdminCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

async function apiJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const method = (options.method || 'GET').toUpperCase();
  if (
    url.startsWith('/api/admin') &&
    inMemoryCsrfToken &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)
  ) {
    headers.set('X-CSRF-Token', inMemoryCsrfToken);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let parsed: unknown = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { error: text };
    }
  }

  if (!res.ok) {
    const rawErr =
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : '';
    const errMsg =
      rawErr && /NOT_FOUND/i.test(rawErr) && !rawErr.trim().startsWith('{')
        ? 'API endpoint is unavailable on this deployment. Please redeploy with the updated Vercel configuration.'
        : rawErr || `Request failed (${res.status})`;
    const error = new Error(errMsg) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }

  return parsed as T;
}

// Public endpoints
export function fetchPublicPortfolio(signal?: AbortSignal): Promise<PublicPortfolioPayload> {
  return apiJson<PublicPortfolioPayload>('/api/portfolio', { signal });
}

export function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string; createdAt: string }> {
  return apiJson('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function trackConversionEvent(payload: {
  eventType: 'cv_download' | 'chatbot_interaction' | 'project_click';
  label?: string;
  sessionId?: string;
  visitorId?: string;
}): Promise<{ ok: boolean }> {
  return apiJson('/api/analytics/event', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Admin Auth
export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await apiJson<AdminAuthStatus>('/api/admin/auth/status');
  setAdminCsrfToken(res.csrfToken);
  return res;
}

export async function setupInitialAdmin(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AdminUser; csrfToken: string; inactivityTimeoutMinutes: number }> {
  const res = await apiJson<{
    user: AdminUser;
    csrfToken: string;
    inactivityTimeoutMinutes: number;
  }>('/api/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAdminCsrfToken(res.csrfToken);
  return res;
}

export async function loginAdmin(payload: {
  email: string;
  password: string;
}): Promise<{ user: AdminUser; csrfToken: string; inactivityTimeoutMinutes: number }> {
  const res = await apiJson<{
    user: AdminUser;
    csrfToken: string;
    inactivityTimeoutMinutes: number;
  }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAdminCsrfToken(res.csrfToken);
  return res;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiJson('/api/admin/auth/logout', { method: 'POST' });
  } finally {
    setAdminCsrfToken(null);
  }
}

export function updateAdminOwnProfile(payload: {
  name: string;
  email: string;
}): Promise<{ user: AdminUser }> {
  return apiJson('/api/admin/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function changeAdminPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean }> {
  return apiJson('/api/admin/auth/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// Admin Users & Audit (Super Admin)
export function fetchAdminUsers(): Promise<{ users: AdminUser[] }> {
  return apiJson('/api/admin/auth/users');
}

export function createAdminUser(payload: {
  name: string;
  email: string;
  role: 'super_admin' | 'editor';
  password: string;
}): Promise<{ user: AdminUser }> {
  return apiJson('/api/admin/auth/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminUser(
  id: string,
  payload: { role?: 'super_admin' | 'editor'; active?: boolean }
): Promise<{ user: AdminUser }> {
  return apiJson(`/api/admin/auth/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAdminUser(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/auth/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchLoginAudit(limit = 80): Promise<{ entries: LoginAuditEntry[] }> {
  return apiJson(`/api/admin/auth/audit?limit=${limit}`);
}

// Analytics
export function fetchAnalyticsDashboard(params: {
  from?: string;
  to?: string;
  granularity?: string;
}): Promise<AnalyticsDashboardResponse> {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.granularity) qs.set('granularity', params.granularity);
  return apiJson(`/api/admin/analytics/dashboard?${qs.toString()}`);
}

export function purgeAnalyticsData(payload: {
  scope: 'all' | 'older';
  olderThanDays?: number;
}): Promise<{ ok: boolean; deletedSessions: number }> {
  return apiJson('/api/admin/analytics/purge', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// CMS Management
export function fetchAdminCmsAll(): Promise<{
  profile: CmsProfile;
  projects: CmsProject[];
  skills: CmsSkillCategory[];
  experience: CmsExperienceEntry[];
  certificates: CmsCertificate[];
  blogPosts: CmsBlogPost[];
  chatbotKnowledge: CmsChatbotKnowledge[];
}> {
  return apiJson('/api/admin/cms/all');
}

export function saveAdminProfile(profile: CmsProfile): Promise<{ profile: CmsProfile }> {
  return apiJson('/api/admin/cms/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}

export function createAdminProject(
  project: Omit<CmsProject, 'id' | 'createdAt' | 'updatedAt'>
): Promise<{ project: CmsProject }> {
  return apiJson('/api/admin/cms/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
}

export function updateAdminProject(
  id: string,
  project: Partial<CmsProject>
): Promise<{ project: CmsProject }> {
  return apiJson(`/api/admin/cms/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(project),
  });
}

export function deleteAdminProject(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/cms/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function syncAdminGithubRepos(): Promise<{
  ok: boolean;
  added: number;
  updated: number;
  totalFetched: number;
  projects: CmsProject[];
}> {
  return apiJson('/api/admin/cms/github-sync', { method: 'POST' });
}

export function saveAdminSkills(
  categories: CmsSkillCategory[]
): Promise<{ skills: CmsSkillCategory[] }> {
  return apiJson('/api/admin/cms/skills', {
    method: 'PUT',
    body: JSON.stringify({ categories }),
  });
}

export function createAdminExperience(
  entry: Omit<CmsExperienceEntry, 'id'>
): Promise<{ entry: CmsExperienceEntry }> {
  return apiJson('/api/admin/cms/experience', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export function updateAdminExperience(
  id: string,
  entry: Partial<CmsExperienceEntry>
): Promise<{ entry: CmsExperienceEntry }> {
  return apiJson(`/api/admin/cms/experience/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(entry),
  });
}

export function deleteAdminExperience(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/cms/experience/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createAdminCertificate(
  cert: Omit<CmsCertificate, 'id' | 'createdAt'>
): Promise<{ certificate: CmsCertificate }> {
  return apiJson('/api/admin/cms/certificates', {
    method: 'POST',
    body: JSON.stringify(cert),
  });
}

export function updateAdminCertificate(
  id: string,
  cert: Partial<CmsCertificate>
): Promise<{ certificate: CmsCertificate }> {
  return apiJson(`/api/admin/cms/certificates/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(cert),
  });
}

export function deleteAdminCertificate(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/cms/certificates/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createAdminBlogPost(
  post: Omit<CmsBlogPost, 'id' | 'slug' | 'createdAt' | 'updatedAt'> & { slug?: string }
): Promise<{ post: CmsBlogPost }> {
  return apiJson('/api/admin/cms/blog', {
    method: 'POST',
    body: JSON.stringify(post),
  });
}

export function updateAdminBlogPost(
  id: string,
  post: Partial<CmsBlogPost>
): Promise<{ post: CmsBlogPost }> {
  return apiJson(`/api/admin/cms/blog/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(post),
  });
}

export function deleteAdminBlogPost(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/cms/blog/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createAdminChatbotKnowledge(
  entry: Omit<CmsChatbotKnowledge, 'id' | 'updatedAt'>
): Promise<{ entry: CmsChatbotKnowledge }> {
  return apiJson('/api/admin/cms/chatbot-knowledge', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export function updateAdminChatbotKnowledge(
  id: string,
  entry: Partial<CmsChatbotKnowledge>
): Promise<{ entry: CmsChatbotKnowledge }> {
  return apiJson(`/api/admin/cms/chatbot-knowledge/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(entry),
  });
}

export function deleteAdminChatbotKnowledge(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/cms/chatbot-knowledge/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function testAdminChatbotPrompt(
  prompt: string
): Promise<{ reply: string; groundedTopics: string[]; cached: boolean }> {
  return apiJson('/api/admin/cms/chatbot-test', {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  });
}

export function uploadAdminImage(
  dataUrl: string,
  meta?: { originalName?: string; category?: string; altText?: string }
): Promise<{ url: string; asset: MediaAsset }> {
  return apiJson('/api/admin/uploads', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, ...(meta || {}) }),
  });
}

export function fetchAdminMedia(): Promise<{ assets: MediaAsset[] }> {
  return apiJson('/api/admin/media');
}

export function updateAdminMedia(
  id: string,
  payload: { category?: string; altText?: string }
): Promise<{ asset: MediaAsset }> {
  return apiJson(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAdminMedia(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Contact Inbox
export function fetchAdminMessages(params: {
  status?: string;
  search?: string;
}): Promise<{
  messages: ContactMessage[];
  counts: { total: number; unread: number; read: number; archived: number };
}> {
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.search) qs.set('search', params.search);
  return apiJson(`/api/admin/messages?${qs.toString()}`);
}

export function updateAdminMessageStatus(
  id: string,
  status: ContactMessageStatus
): Promise<{ message: ContactMessage }> {
  return apiJson(`/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function deleteAdminMessage(id: string): Promise<{ ok: boolean }> {
  return apiJson(`/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Settings & Reports & Backup
export function fetchAdminSettings(): Promise<{ settings: SiteAdminSettings }> {
  return apiJson('/api/admin/settings');
}

export function saveAdminSettings(
  settings: Partial<SiteAdminSettings>
): Promise<{ settings: SiteAdminSettings }> {
  return apiJson('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export function fetchReportSummary(params: {
  from?: string;
  to?: string;
  granularity?: string;
}): Promise<{
  generatedAt: string;
  analytics: AnalyticsDashboardResponse;
  projects: Array<{
    title: string;
    language: string;
    featured: boolean;
    visible: boolean;
    source: string;
    hasLiveDemo: boolean;
    updatedAt: string;
  }>;
  messageSummary: Array<{ status: string; count: number }>;
  recentMessages: Array<{
    id: string;
    name: string;
    subject: string;
    status: string;
    created_at: string;
  }>;
}> {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.granularity) qs.set('granularity', params.granularity);
  return apiJson(`/api/admin/reports/summary?${qs.toString()}`);
}

export function restorePortfolioBackup(payload: unknown): Promise<{ ok: boolean }> {
  return apiJson('/api/admin/restore', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
