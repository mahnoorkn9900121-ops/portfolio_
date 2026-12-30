export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  blog: string;
  company: string | null;
  twitter_username: string | null;
  public_repos: number;
  public_gists: number;
  followers: number;
  following: number;
  created_at: string;
  updated_at: string;
  html_url: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  watchers_count: number;
  forks_count: number;
  open_issues_count: number;
  topics: string[];
  fork: boolean;
  archived: boolean;
  default_branch: string;
  size: number;
  created_at: string;
  updated_at: string;
  pushed_at: string;
}

export interface GitHubEvent {
  id: string;
  type: string;
  repo: {
    id: number;
    name: string;
    url: string;
  };
  created_at: string;
  payload?: {
    action?: string;
    ref?: string;
    ref_type?: string;
    size?: number;
  };
}

export interface LanguageStat {
  language: string;
  count: number;
  percentage: number;
  color: string;
}

export interface GitHubRateLimitInfo {
  remaining: number | null;
  limit: number | null;
  resetAt: Date | null;
}

export interface GitHubErrorInfo {
  message: string;
  isRateLimited: boolean;
  resetAt: Date | null;
  statusCode?: number;
}

export interface GitHubPortfolioData {
  user: GitHubUser;
  repos: GitHubRepo[];
  events: GitHubEvent[];
  languages: LanguageStat[];
  totalStars: number;
  totalForks: number;
  liveDemoCount: number;
  rateLimit: GitHubRateLimitInfo;
  fetchedAt: string;
}

export type SortOption = 'updated' | 'created' | 'stars' | 'name';
export type ViewMode = 'grid' | 'list';

export interface PortfolioPreferences {
  viewMode: ViewMode;
  defaultSort: SortOption;
  showOnlyLiveDemos: boolean;
  showActivityFeed: boolean;
}

export interface ContactDraft {
  name: string;
  email: string;
  subject: string;
  message: string;
  updatedAt: string;
}
