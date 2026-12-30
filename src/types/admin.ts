export type AdminRole = 'super_admin' | 'editor';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminAuthStatus {
  hasAdmins: boolean;
  authenticated: boolean;
  user: AdminUser | null;
  csrfToken: string | null;
  inactivityTimeoutMinutes: number;
}

export interface SiteAdminSettings {
  siteName: string;
  analyticsEnabled: boolean;
  respectDnt: boolean;
  consentRequired: boolean;
  consentBannerText: string;
  dataRetentionDays: number;
  emailNotificationsEnabled: boolean;
  inactivityTimeoutMinutes: number;
  updatedAt: string;
}

export type ContactMessageStatus = 'unread' | 'read' | 'archived';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
  readAt: string | null;
}

export interface LoginAuditEntry {
  id: string;
  email: string;
  success: boolean;
  reason: string | null;
  userAgent: string;
  country: string;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  originalName: string;
  category: string;
  altText: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
}

export interface AnalyticsOverviewMetrics {
  totalVisitors: number;
  totalPageViews: number;
  uniqueVisitors: number;
  returningVisitors: number;
  newVisitors: number;
  onlineNow: number;
  totalProjects: number;
  featuredProjects: number;
  totalMessages: number;
  unreadMessages: number;
  avgSessionDurationSeconds: number;
  dailyVisitors: number;
  weeklyVisitors: number;
  monthlyVisitors: number;
  yearlyVisitors: number;
  cvDownloads: number;
  chatbotInteractions: number;
  projectClicks: number;
}

export interface TimeSeriesPoint {
  bucket: string;
  label: string;
  visitors: number;
  pageViews: number;
  uniqueVisitors: number;
  chatbotInteractions?: number;
  cvDownloads?: number;
}

export interface BreakdownItem {
  name: string;
  value: number;
  secondary?: number;
  code?: string;
}

export interface VisitorSessionRow {
  sessionId: string;
  visitorId: string;
  firstVisitAt: string;
  lastActivityAt: string;
  visitCount: number;
  totalPageviews: number;
  isReturning: boolean;
  referrer: string;
  trafficSource: string;
  deviceType: string;
  browser: string;
  os: string;
  screenResolution: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  timezone: string;
  totalDurationSeconds: number;
  pagesVisited: string[];
}

export interface LiveVisitorEntry {
  sessionId: string;
  visitorId: string;
  currentPage: string;
  currentSection: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  timezone: string;
  deviceType: string;
  browser: string;
  os: string;
  startedAt: string;
  lastActivityAt: string;
  pageCount: number;
}

export interface AnalyticsDashboardResponse {
  overview: AnalyticsOverviewMetrics;
  granularity: 'daily' | 'weekly' | 'monthly' | 'yearly';
  range: { from: string; to: string };
  timeSeries: TimeSeriesPoint[];
  countries: BreakdownItem[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
  operatingSystems: BreakdownItem[];
  trafficSources: BreakdownItem[];
  popularPages: BreakdownItem[];
  newVsReturning: BreakdownItem[];
  recentSessions: VisitorSessionRow[];
}
