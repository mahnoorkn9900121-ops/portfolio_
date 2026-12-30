export interface CmsSectionVisibility {
  hero: boolean;
  about: boolean;
  skills: boolean;
  projects: boolean;
  githubStats: boolean;
  experience: boolean;
  certificates: boolean;
  blog: boolean;
  contact: boolean;
}

export interface CmsProfile {
  displayName: string;
  handle: string;
  roleTitle: string;
  location: string;
  availabilityStatus: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  heroHeadlinePrefix: string;
  heroHeadlineAccent: string;
  heroHeadlineSuffix: string;
  heroIntro: string;
  heroWorkspaceImage: string;
  portraitImage?: string;
  aboutSummary: string;
  aboutParagraphs: string[];
  careerGoals: string[];
  cvSummary?: string;
  cvEducation?: string;
  cvFocusAreas?: string[];
  cvLanguages?: string[];
  seoTitle: string;
  seoDescription: string;
  sectionVisibility: CmsSectionVisibility;
}

export type ProjectCategory =
  | 'AI Projects'
  | 'Python Projects'
  | 'Web Applications'
  | 'Data Analysis'
  | 'Full-Stack Applications'
  | 'Experimental Projects';

export type ProjectStatus = 'Live' | 'Completed' | 'In Progress' | 'Prototype';

export interface CmsProject {
  id: string;
  repoName: string;
  title: string;
  description: string;
  language: string;
  category: ProjectCategory;
  status: ProjectStatus;
  features: string[];
  challenges: string;
  solution: string;
  learningOutcomes: string;
  screenshots: string[];
  githubUrl: string;
  liveUrl: string;
  imageUrl: string;
  featured: boolean;
  visible: boolean;
  sortOrder: number;
  source: 'github' | 'custom';
  createdAt: string;
  updatedAt: string;
}

export interface CmsSkillItem {
  name: string;
  detail: string;
  bullets?: string[];
  level: number;
  showProficiency?: boolean;
  icon?: string;
}

export interface CmsSkillCategory {
  id: string;
  title: string;
  summary: string;
  icon?: string;
  sortOrder: number;
  items: CmsSkillItem[];
}

export interface CmsExperienceEntry {
  id: string;
  period: string;
  category: 'Education' | 'Focus Area' | 'Milestone' | 'Experience';
  title: string;
  organization: string;
  description: string;
  highlights: string[];
  sortOrder: number;
}

export interface CmsCertificate {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialId: string;
  verifyUrl: string;
  imageUrl: string;
  category: string;
  description: string;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface CmsBlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  tags: string[];
  codeSnippet: string;
  codeLanguage: string;
  readingTimeMinutes: number;
  published: boolean;
  featured: boolean;
  coverImage: string;
  createdAt: string;
  updatedAt: string;
}

export interface CmsChatbotKnowledge {
  id: string;
  topic: string;
  category: string;
  content: string;
  tags: string[];
  enabled: boolean;
  priority: number;
  updatedAt: string;
}

export interface PublicSiteSettings {
  siteName: string;
  analyticsEnabled: boolean;
  respectDnt: boolean;
  consentRequired: boolean;
  consentBannerText: string;
}

export interface PublicPortfolioPayload {
  profile: CmsProfile;
  projects: CmsProject[];
  skills: CmsSkillCategory[];
  experience: CmsExperienceEntry[];
  certificates: CmsCertificate[];
  blogPosts: CmsBlogPost[];
  settings: PublicSiteSettings;
}
