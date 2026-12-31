import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  DEVELOPER_PROFILE,
  EDUCATION_TIMELINE,
  HIDDEN_REPO_NAMES,
  inferProjectMeta,
  SKILL_CATEGORIES,
} from '../src/data/profile.ts';
import type { MediaAsset, SiteAdminSettings } from '../src/types/admin.ts';
import type {
  CmsBlogPost,
  CmsCertificate,
  CmsChatbotKnowledge,
  CmsExperienceEntry,
  CmsProfile,
  CmsProject,
  CmsSkillCategory,
  ProjectCategory,
  ProjectStatus,
} from '../src/types/cms.ts';

const BASE_RUNTIME_DIR =
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
    ? path.join('/tmp', 'portfolio-runtime')
    : process.cwd();
const DATA_DIR = path.resolve(BASE_RUNTIME_DIR, 'data');
export const UPLOADS_DIR = path.resolve(BASE_RUNTIME_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'portfolio.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'editor')),
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    id TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL,
    token_hash TEXT UNIQUE NOT NULL,
    csrf_token TEXT NOT NULL,
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    last_active_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS login_audit (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    success INTEGER NOT NULL,
    reason TEXT,
    user_agent TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT 'Unknown',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cms_kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cms_projects (
    id TEXT PRIMARY KEY,
    repo_name TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'TypeScript',
    category TEXT NOT NULL DEFAULT 'Web Applications',
    status TEXT NOT NULL DEFAULT 'Completed',
    features_json TEXT NOT NULL DEFAULT '[]',
    challenges TEXT NOT NULL DEFAULT '',
    solution TEXT NOT NULL DEFAULT '',
    learning_outcomes TEXT NOT NULL DEFAULT '',
    screenshots_json TEXT NOT NULL DEFAULT '[]',
    github_url TEXT NOT NULL DEFAULT '',
    live_url TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    visible INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'custom' CHECK (source IN ('github', 'custom')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cms_skill_categories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '',
    items_json TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS cms_experience (
    id TEXT PRIMARY KEY,
    period TEXT NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    organization TEXT NOT NULL,
    description TEXT NOT NULL,
    highlights_json TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS cms_certificates (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    issuer TEXT NOT NULL,
    date TEXT NOT NULL DEFAULT '',
    credential_id TEXT NOT NULL DEFAULT '',
    verify_url TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'AI & Python',
    description TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cms_blog_posts (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Artificial Intelligence',
    excerpt TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    code_snippet TEXT NOT NULL DEFAULT '',
    code_language TEXT NOT NULL DEFAULT 'python',
    reading_time_minutes INTEGER NOT NULL DEFAULT 4,
    published INTEGER NOT NULL DEFAULT 1,
    featured INTEGER NOT NULL DEFAULT 0,
    cover_image TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cms_chatbot_knowledge (
    id TEXT PRIMARY KEY,
    topic TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    content TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    enabled INTEGER NOT NULL DEFAULT 1,
    priority INTEGER NOT NULL DEFAULT 5,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    original_name TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'General',
    alt_text TEXT NOT NULL DEFAULT '',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    mime_type TEXT NOT NULL DEFAULT 'image/png',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
    created_at TEXT NOT NULL,
    read_at TEXT
  );

  CREATE TABLE IF NOT EXISTS analytics_sessions (
    session_id TEXT PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    first_visit_at TEXT NOT NULL,
    last_activity_at TEXT NOT NULL,
    visit_count INTEGER NOT NULL DEFAULT 1,
    total_pageviews INTEGER NOT NULL DEFAULT 0,
    is_returning INTEGER NOT NULL DEFAULT 0,
    referrer TEXT NOT NULL DEFAULT 'Direct',
    traffic_source TEXT NOT NULL DEFAULT 'Direct',
    device_type TEXT NOT NULL DEFAULT 'Desktop',
    browser TEXT NOT NULL DEFAULT 'Unknown',
    os TEXT NOT NULL DEFAULT 'Unknown',
    screen_resolution TEXT NOT NULL DEFAULT 'Unknown',
    country TEXT NOT NULL DEFAULT 'Unknown',
    country_code TEXT NOT NULL DEFAULT 'XX',
    region TEXT NOT NULL DEFAULT 'Unknown',
    city TEXT NOT NULL DEFAULT 'Unknown',
    timezone TEXT NOT NULL DEFAULT 'UTC'
  );

  CREATE TABLE IF NOT EXISTS analytics_pageviews (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    visitor_id TEXT NOT NULL,
    page_path TEXT NOT NULL,
    section_name TEXT NOT NULL,
    entered_at TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (session_id) REFERENCES analytics_sessions(session_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL DEFAULT '',
    visitor_id TEXT NOT NULL DEFAULT '',
    event_type TEXT NOT NULL CHECK (event_type IN ('cv_download', 'chatbot_interaction', 'project_click')),
    label TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_visitor ON analytics_sessions(visitor_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_first_visit ON analytics_sessions(first_visit_at);
  CREATE INDEX IF NOT EXISTS idx_sessions_country ON analytics_sessions(country);
  CREATE INDEX IF NOT EXISTS idx_pageviews_entered ON analytics_pageviews(entered_at);
  CREATE INDEX IF NOT EXISTS idx_pageviews_session ON analytics_pageviews(session_id);
  CREATE INDEX IF NOT EXISTS idx_events_type_created ON analytics_events(event_type, created_at);
  CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_login_audit_created ON login_audit(created_at DESC);
`);

function addColumnSafe(table: string, definition: string): void {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
  } catch {
    // Column already exists
  }
}

addColumnSafe('cms_skill_categories', "icon TEXT NOT NULL DEFAULT ''");
addColumnSafe('cms_projects', "category TEXT NOT NULL DEFAULT 'Web Applications'");
addColumnSafe('cms_projects', "status TEXT NOT NULL DEFAULT 'Completed'");
addColumnSafe('cms_projects', "features_json TEXT NOT NULL DEFAULT '[]'");
addColumnSafe('cms_projects', "challenges TEXT NOT NULL DEFAULT ''");
addColumnSafe('cms_projects', "solution TEXT NOT NULL DEFAULT ''");
addColumnSafe('cms_projects', "learning_outcomes TEXT NOT NULL DEFAULT ''");
addColumnSafe('cms_projects', "screenshots_json TEXT NOT NULL DEFAULT '[]'");

export const DEFAULT_CMS_PROFILE: CmsProfile = {
  displayName: DEVELOPER_PROFILE.displayName,
  handle: DEVELOPER_PROFILE.handle,
  roleTitle: DEVELOPER_PROFILE.roleTitle,
  location: DEVELOPER_PROFILE.location,
  availabilityStatus: DEVELOPER_PROFILE.availabilityStatus,
  email: DEVELOPER_PROFILE.email,
  githubUrl: DEVELOPER_PROFILE.githubUrl,
  linkedinUrl: DEVELOPER_PROFILE.linkedinUrl,
  heroHeadlinePrefix: 'Building Python,',
  heroHeadlineAccent: 'AI & interactive 3D',
  heroHeadlineSuffix: 'web experiences.',
  heroIntro: DEVELOPER_PROFILE.intro,
  heroWorkspaceImage: DEVELOPER_PROFILE.heroWorkspaceImage,
  portraitImage: '/assets/portrait/mahnoor-800.webp',
  aboutSummary:
    'Python Developer and Aspiring AI Developer connecting data workflows with clean TypeScript and interactive 3D web craft.',
  aboutParagraphs: DEVELOPER_PROFILE.aboutParagraphs,
  careerGoals: DEVELOPER_PROFILE.careerGoals,
  cvSummary: DEVELOPER_PROFILE.cvSummary,
  cvEducation: DEVELOPER_PROFILE.cvEducation,
  cvFocusAreas: DEVELOPER_PROFILE.cvFocusAreas,
  cvLanguages: DEVELOPER_PROFILE.cvLanguages,
  seoTitle: 'Mahnoor — Python Developer | Aspiring AI Developer',
  seoDescription:
    'Explore Python data workflows, AI-powered interfaces, interactive GSAP & 3D web apps, and open-source GitHub repositories built by Mahnoor (@realMahnoor).',
  sectionVisibility: {
    hero: true,
    about: true,
    skills: true,
    projects: true,
    githubStats: true,
    experience: true,
    certificates: true,
    blog: true,
    contact: true,
  },
};

export const DEFAULT_SITE_SETTINGS: SiteAdminSettings = {
  siteName: 'Mahnoor Portfolio',
  analyticsEnabled: true,
  respectDnt: true,
  consentRequired: true,
  consentBannerText:
    'This portfolio uses privacy-friendly anonymous session analytics (no cookies, no personal tracking, approximate region only) to understand which projects and sections visitors explore.',
  dataRetentionDays: 180,
  emailNotificationsEnabled: true,
  inactivityTimeoutMinutes: 30,
  updatedAt: new Date().toISOString(),
};

const INITIAL_BLOG_POSTS: Array<Omit<CmsBlogPost, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'blog-pandas-eda',
    slug: 'structured-eda-with-python-and-pandas',
    title: 'Structured Data Cleaning & Exploratory Analysis with Python and Pandas',
    category: 'Python & Data Analysis',
    excerpt:
      'Lessons from structuring reproducible Jupyter Notebooks: normalizing messy columns, handling null distributions cleanly, and summarizing tabular metrics before modeling.',
    content:
      'Working on exploratory data workflows in Python taught me that reliable analysis starts long before charts or machine learning models. In my pandas repository, I focus on predictable inspection steps—checking shapes, column dtypes, missingness ratios, and duplicated rows right at the top of the notebook.\n\nOnce the schema is verified, chaining clean Pandas transformations makes every metric reproducible. Keeping raw inputs separate from cleaned DataFrames prevents subtle silent bugs when iterating on grouped aggregations or summary tables.\n\nNext on my learning path: pairing cleaned Pandas pipelines with automated validation rules and lightweight Python APIs so datasets can power live browser dashboards.',
    tags: ['Python', 'Pandas', 'NumPy', 'Jupyter', 'EDA'],
    codeSnippet: `import pandas as pd

def summarize_clean_frame(df: pd.DataFrame) -> pd.DataFrame:
    cleaned = df.dropna(how="all").copy()
    cleaned.columns = [col.strip().lower().replace(" ", "_") for col in cleaned.columns]
    return (
        cleaned.isna()
        .sum()
        .to_frame(name="missing_count")
        .assign(dtype=cleaned.dtypes.astype(str))
    )`,
    codeLanguage: 'python',
    readingTimeMinutes: 4,
    published: true,
    featured: true,
    coverImage: DEVELOPER_PROFILE.featuredRepoImages['pandas'] || '',
  },
  {
    id: 'blog-rag-chatbots',
    slug: 'designing-grounded-portfolio-ai-chatbots',
    title: 'Designing Grounded Conversational AI Interfaces with Retrieval Context',
    category: 'Artificial Intelligence',
    excerpt:
      'How retrieval scoring, strict grounding prompts, and streaming responses prevent hallucinated portfolio claims while keeping latency low.',
    content:
      'Building conversational interfaces—from my ai-chatbot and professional-ai-chatbot repositories to this live portfolio assistant—highlighted an important engineering boundary: style alone is never enough if an assistant guesses facts.\n\nUsing retrieval-augmented context selection (RAG concepts), the backend scores each visitor question against verified portfolio projects, skills, articles, and admin-curated knowledge entries before generating a streamed reply.\n\nEqually important is security hygiene: keeping API keys strictly on the Express server, enforcing rate limits per IP, and ensuring private admin tables never enter model context.',
    tags: ['Artificial Intelligence', 'LLM', 'RAG', 'TypeScript', 'Prompt Engineering'],
    codeSnippet: `const scoreEntry = (queryTokens: string[], text: string): number => {
  const haystack = text.toLowerCase();
  return queryTokens.reduce(
    (score, token) => (haystack.includes(token) ? score + 1 : score),
    0
  );
};`,
    codeLanguage: 'typescript',
    readingTimeMinutes: 5,
    published: true,
    featured: false,
    coverImage: DEVELOPER_PROFILE.featuredRepoImages['ai-chatbot'] || '',
  },
  {
    id: 'blog-gsap-webgl',
    slug: 'orchestrating-3d-gsap-carousels-and-webgl',
    title: 'Orchestrating Seamless 3D GSAP Carousels & Responsive WebGL',
    category: 'Web Development',
    excerpt:
      'Practical engineering techniques for GPU-composited horizontal loops, Draggable inertia, and lightweight Three.js hero scenes that adapt smoothly to device constraints.',
    content:
      'Interactive motion should elevate clarity rather than slow down a browser. When building the seamless 3D showcase carousel, combining GSAP timelines with Draggable snapping and GPU transforms keeps card motion responsive on both mouse and touch screens.\n\nFor 3D WebGL hubs, detecting software renderers or prefers-reduced-motion ensures visitors on low-power devices receive clean, crisp visuals without dropped frames.',
    tags: ['GSAP', 'Three.js', 'React', 'TypeScript', 'Performance'],
    codeSnippet: `const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;`,
    codeLanguage: 'typescript',
    readingTimeMinutes: 4,
    published: true,
    featured: false,
    coverImage: DEVELOPER_PROFILE.featuredRepoImages['SOLIS-ATELIER'] || '',
  },
];

const INITIAL_CHATBOT_KNOWLEDGE: Array<Omit<CmsChatbotKnowledge, 'updatedAt'>> = [
  {
    id: 'kb-identity',
    topic: 'Developer Identity & Focus',
    category: 'Profile',
    content:
      'Mahnoor is a Python Developer and Aspiring AI Developer (GitHub: @realMahnoor). She builds Python data analysis workflows (Pandas, NumPy, Jupyter), conversational AI interfaces, and modern React/Next.js/TypeScript web applications.',
    tags: ['mahnoor', 'python', 'ai', 'bio'],
    enabled: true,
    priority: 10,
  },
  {
    id: 'kb-ai-python',
    topic: 'Python & AI Skill Stack',
    category: 'Skills',
    content:
      'Mahnoor actively builds with Python, Pandas, NumPy, Jupyter Notebooks, Data Cleaning & EDA, Generative AI, Prompt Engineering, RAG concepts, AI Chatbots, NLP basics, Machine Learning foundations, TypeScript, React, Next.js, Tailwind CSS, GSAP, Three.js, Node.js, Express, SQLite, Git/GitHub, and Vercel.',
    tags: ['python', 'pandas', 'numpy', 'ai', 'ml', 'rag', 'skills', 'stack'],
    enabled: true,
    priority: 9,
  },
  {
    id: 'kb-live-demos',
    topic: 'Live Deployed Web Applications',
    category: 'Projects',
    content:
      'Mahnoor has 6 live Vercel web deployments among her 17 public repositories: SOLIS-ATELIER (https://solisatelier.vercel.app), E-commerce-website (https://ecommercewebsite-dun-eta.vercel.app), E-commerce. (https://ecommercestore-blond.vercel.app), chrono-void (https://chrono-void-jade.vercel.app), jobportal (https://jobportal-one-alpha.vercel.app), and ludo-champion (https://ludo-champion.vercel.app), alongside ai-chatbot, professional-ai-chatbot, watsapp, highway-hero, and pandas.',
    tags: ['projects', 'vercel', 'live', 'demo', 'github', 'repos'],
    enabled: true,
    priority: 9,
  },
  {
    id: 'kb-hiring',
    topic: 'Collaboration & Contact Information',
    category: 'Contact',
    content:
      'Mahnoor is open to remote Python Developer, Aspiring AI Developer, Data Analysis, and Full-Stack Web internships or engineering opportunities worldwide. Reach her directly at mahnoorkn9900121@gmail.com, via LinkedIn/GitHub, or using the Contact form.',
    tags: ['hire', 'contact', 'email', 'internship', 'remote'],
    enabled: true,
    priority: 8,
  },
];

function seedInitialData(): void {
  const now = new Date().toISOString();

  const profileRow = db
    .prepare('SELECT value FROM cms_kv WHERE key = ?')
    .get('profile') as { value: string } | undefined;
  if (!profileRow) {
    db.prepare('INSERT INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)').run(
      'profile',
      JSON.stringify(DEFAULT_CMS_PROFILE),
      now
    );
  } else {
    // Safe migration from previous identity ('Mahnoor Khan' or 'Mahnoor Rehman') to 'Mahnoor' while preserving custom edits like portraitImage
    try {
      const parsed = JSON.parse(profileRow.value) as Partial<CmsProfile>;
      const rawJsonLower = profileRow.value.toLowerCase();
      const needsLocationMigration =
        rawJsonLower.includes('karachi') || rawJsonLower.includes('pakistan');
      if (
        parsed.displayName === 'Mahnoor Khan' ||
        parsed.displayName === 'Mahnoor Rehman' ||
        needsLocationMigration
      ) {
        const migrated: CmsProfile = {
          ...DEFAULT_CMS_PROFILE,
          ...parsed,
          displayName: DEFAULT_CMS_PROFILE.displayName,
          roleTitle: DEFAULT_CMS_PROFILE.roleTitle,
          location: DEFAULT_CMS_PROFILE.location,
          availabilityStatus: DEFAULT_CMS_PROFILE.availabilityStatus,
          heroHeadlinePrefix: DEFAULT_CMS_PROFILE.heroHeadlinePrefix,
          heroHeadlineAccent: DEFAULT_CMS_PROFILE.heroHeadlineAccent,
          heroHeadlineSuffix: DEFAULT_CMS_PROFILE.heroHeadlineSuffix,
          heroIntro: DEFAULT_CMS_PROFILE.heroIntro,
          aboutSummary: DEFAULT_CMS_PROFILE.aboutSummary,
          aboutParagraphs: DEFAULT_CMS_PROFILE.aboutParagraphs,
          careerGoals: DEFAULT_CMS_PROFILE.careerGoals,
          cvSummary: DEFAULT_CMS_PROFILE.cvSummary,
          cvEducation: DEFAULT_CMS_PROFILE.cvEducation,
          cvFocusAreas: DEFAULT_CMS_PROFILE.cvFocusAreas,
          cvLanguages: DEFAULT_CMS_PROFILE.cvLanguages,
          seoTitle: DEFAULT_CMS_PROFILE.seoTitle,
          seoDescription: DEFAULT_CMS_PROFILE.seoDescription,
          portraitImage: parsed.portraitImage || '',
          sectionVisibility: {
            ...DEFAULT_CMS_PROFILE.sectionVisibility,
            ...(parsed.sectionVisibility || {}),
          },
        };
        db.prepare('UPDATE cms_kv SET value = ?, updated_at = ? WHERE key = ?').run(
          JSON.stringify(migrated),
          now,
          'profile'
        );
      }

      // One-time update to Mahnoor's refined studio headshot when empty or using previous default
      const portraitSeedFlag = db
        .prepare('SELECT value FROM cms_kv WHERE key = ?')
        .get('seeded_portrait_refined_v2') as { value: string } | undefined;
      if (!portraitSeedFlag) {
        const latestRow = db
          .prepare('SELECT value FROM cms_kv WHERE key = ?')
          .get('profile') as { value: string } | undefined;
        const latest = latestRow ? (JSON.parse(latestRow.value) as Partial<CmsProfile>) : parsed;
        const currentPortrait = (latest.portraitImage || '').trim();
        if (
          !currentPortrait ||
          currentPortrait === '/assets/aistudio/maaan_310f8eba.jpeg'
        ) {
          db.prepare('UPDATE cms_kv SET value = ?, updated_at = ? WHERE key = ?').run(
            JSON.stringify({
              ...DEFAULT_CMS_PROFILE,
              ...latest,
              portraitImage: DEFAULT_CMS_PROFILE.portraitImage,
            }),
            now,
            'profile'
          );
        }
        db.prepare(
          'INSERT OR REPLACE INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)'
        ).run('seeded_portrait_refined_v2', '1', now);
      }

      // One-time migration from 1.7MB PNG headshot to crisp responsive WebP portrait
      const webpPortraitFlag = db
        .prepare('SELECT value FROM cms_kv WHERE key = ?')
        .get('seeded_portrait_webp_v3') as { value: string } | undefined;
      if (!webpPortraitFlag) {
        const latestRow = db
          .prepare('SELECT value FROM cms_kv WHERE key = ?')
          .get('profile') as { value: string } | undefined;
        const latest = latestRow ? (JSON.parse(latestRow.value) as Partial<CmsProfile>) : parsed;
        const currentPortrait = (latest.portraitImage || '').trim();
        if (
          !currentPortrait ||
          currentPortrait === '/assets/aistudio/Refined_Natural_Studio_Headshot_2f0fb7a3.png' ||
          currentPortrait === '/assets/aistudio/maaan_310f8eba.jpeg'
        ) {
          db.prepare('UPDATE cms_kv SET value = ?, updated_at = ? WHERE key = ?').run(
            JSON.stringify({
              ...DEFAULT_CMS_PROFILE,
              ...latest,
              portraitImage: DEFAULT_CMS_PROFILE.portraitImage,
            }),
            now,
            'profile'
          );
        }
        db.prepare(
          'INSERT OR REPLACE INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)'
        ).run('seeded_portrait_webp_v3', '1', now);
      }

      // One-time migration from previous GitHub handle ('mahnoorkn9900121-ops') to 'realMahnoor'
      const ghHandleFlag = db
        .prepare('SELECT value FROM cms_kv WHERE key = ?')
        .get('migrated_github_realMahnoor_v1') as { value: string } | undefined;
      if (!ghHandleFlag) {
        const latestRow = db
          .prepare('SELECT value FROM cms_kv WHERE key = ?')
          .get('profile') as { value: string } | undefined;
        const latest = latestRow ? (JSON.parse(latestRow.value) as Partial<CmsProfile>) : parsed;
        const updatedProfile: Partial<CmsProfile> = {
          ...DEFAULT_CMS_PROFILE,
          ...latest,
          handle:
            !latest.handle || latest.handle === 'mahnoorkn9900121-ops'
              ? 'realMahnoor'
              : latest.handle,
          githubUrl:
            !latest.githubUrl ||
            latest.githubUrl.toLowerCase().includes('github.com/mahnoorkn9900121-ops')
              ? 'https://github.com/realMahnoor'
              : latest.githubUrl,
          seoDescription: (latest.seoDescription || DEFAULT_CMS_PROFILE.seoDescription).replaceAll(
            '@mahnoorkn9900121-ops',
            '@realMahnoor'
          ),
        };
        db.prepare('UPDATE cms_kv SET value = ?, updated_at = ? WHERE key = ?').run(
          JSON.stringify(updatedProfile),
          now,
          'profile'
        );
        db.prepare(
          `UPDATE cms_projects
           SET github_url = REPLACE(github_url, 'github.com/mahnoorkn9900121-ops', 'github.com/realMahnoor'),
               updated_at = ?
           WHERE github_url LIKE '%github.com/mahnoorkn9900121-ops%'`
        ).run(now);
        db.prepare(
          `UPDATE cms_experience
           SET organization = REPLACE(organization, '@mahnoorkn9900121-ops', '@realMahnoor')
           WHERE organization LIKE '%@mahnoorkn9900121-ops%'`
        ).run();
        db.prepare(
          `UPDATE cms_chatbot_knowledge
           SET content = REPLACE(content, '@mahnoorkn9900121-ops', '@realMahnoor')
           WHERE content LIKE '%@mahnoorkn9900121-ops%'`
        ).run();
        db.prepare(
          'INSERT OR REPLACE INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)'
        ).run('migrated_github_realMahnoor_v1', '1', now);
      }
    } catch {
      // Ignore corrupt row fallback
    }
  }

  const settingsRow = db
    .prepare('SELECT value FROM cms_kv WHERE key = ?')
    .get('settings') as { value: string } | undefined;
  if (!settingsRow) {
    db.prepare('INSERT INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)').run(
      'settings',
      JSON.stringify(DEFAULT_SITE_SETTINGS),
      now
    );
  } else {
    try {
      const parsedSettings = JSON.parse(settingsRow.value) as Partial<SiteAdminSettings>;
      if (
        parsedSettings.siteName === 'Mahnoor Khan Portfolio' ||
        parsedSettings.siteName === 'Mahnoor Rehman Portfolio'
      ) {
        db.prepare('UPDATE cms_kv SET value = ?, updated_at = ? WHERE key = ?').run(
          JSON.stringify({
            ...DEFAULT_SITE_SETTINGS,
            ...parsedSettings,
            siteName: 'Mahnoor Portfolio',
          }),
          now,
          'settings'
        );
      }
    } catch {
      // Ignore
    }
  }

  const existingSkillRows = db
    .prepare('SELECT id, title, summary, icon, items_json, sort_order FROM cms_skill_categories')
    .all() as Array<{
    id: string;
    title: string;
    summary: string;
    icon: string;
    items_json: string;
    sort_order: number;
  }>;
  const existingIds = new Set(existingSkillRows.map((r) => r.id));
  const legacyDefaultIds = new Set([
    'ai',
    'python-ecosystem',
    'languages',
    'frontend',
    'backend',
    'tooling',
    'cybersecurity',
  ]);

  const mapSeedSkillItem = (item: (typeof SKILL_CATEGORIES)[number]['items'][number]) => ({
    name: item.name,
    detail: item.detail,
    ...(item.bullets && item.bullets.length > 0 ? { bullets: item.bullets } : {}),
    level: item.level ?? 0,
    showProficiency: Boolean(item.showProficiency),
    icon: item.icon ?? '',
  });

  if (existingIds.size === 0) {
    const insertSkill = db.prepare(
      'INSERT INTO cms_skill_categories (id, title, summary, icon, items_json, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
    );
    SKILL_CATEGORIES.forEach((cat, idx) => {
      insertSkill.run(
        cat.id,
        cat.title,
        cat.summary,
        cat.icon ?? '',
        JSON.stringify(cat.items.map(mapSeedSkillItem)),
        idx
      );
    });
  } else if (!existingIds.has('python-ecosystem') || !existingIds.has('3d-creative')) {
    // Upgrade default taxonomy smoothly while preserving any custom user-created categories
    const customRows = existingSkillRows.filter((r) => !legacyDefaultIds.has(r.id));
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('DELETE FROM cms_skill_categories').run();
      const insertSkill = db.prepare(
        'INSERT INTO cms_skill_categories (id, title, summary, icon, items_json, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
      );
      SKILL_CATEGORIES.forEach((cat, idx) => {
        insertSkill.run(
          cat.id,
          cat.title,
          cat.summary,
          cat.icon ?? '',
          JSON.stringify(cat.items.map(mapSeedSkillItem)),
          idx
        );
      });
      customRows.forEach((row, offset) => {
        insertSkill.run(
          row.id,
          row.title,
          row.summary ?? '',
          row.icon ?? '',
          row.items_json ?? '[]',
          SKILL_CATEGORIES.length + offset
        );
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
    }
  } else if (existingIds.has('cybersecurity')) {
    db.prepare('DELETE FROM cms_skill_categories WHERE id = ?').run('cybersecurity');
  }

  const expCount = (
    db.prepare('SELECT COUNT(*) AS count FROM cms_experience').get() as {
      count: number;
    }
  ).count;
  if (expCount === 0) {
    const insertExp = db.prepare(
      'INSERT INTO cms_experience (id, period, category, title, organization, description, highlights_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    EDUCATION_TIMELINE.forEach((entry, idx) => {
      insertExp.run(
        entry.id,
        entry.period,
        entry.category,
        entry.title,
        entry.organization,
        entry.description,
        JSON.stringify(entry.highlights),
        idx
      );
    });
  } else {
    db.prepare(
      "UPDATE cms_experience SET organization = ? WHERE id = ? AND (LOWER(organization) LIKE '%karachi%' OR LOWER(organization) LIKE '%pakistan%')"
    ).run('Self-Directed AI Engineering · Applied Labs', 'milestone-ai-chatbots');
  }

  const projectsCount = (
    db.prepare('SELECT COUNT(*) AS count FROM cms_projects').get() as {
      count: number;
    }
  ).count;
  if (projectsCount === 0) {
    const featuredSeeds = [
      {
        id: 'seed-solis-atelier',
        repoName: 'SOLIS-ATELIER',
        title: 'SOLIS-ATELIER',
        description:
          'Editorial architectural studio storefront built with TypeScript, responsive collections, and refined interactive product presentation.',
        language: 'TypeScript',
        githubUrl: 'https://github.com/realMahnoor/SOLIS-ATELIER',
        liveUrl: 'https://solisatelier.vercel.app',
        imageUrl: DEVELOPER_PROFILE.featuredRepoImages['SOLIS-ATELIER'] || '',
        featured: true,
        sortOrder: 0,
      },
      {
        id: 'seed-ecommerce-website',
        repoName: 'E-commerce-website',
        title: 'E-commerce-website',
        description:
          'Modern full-stack commerce storefront featuring product discovery, responsive merchandising cards, and stateful cart workflows.',
        language: 'TypeScript',
        githubUrl: 'https://github.com/realMahnoor/E-commerce-website',
        liveUrl: 'https://ecommercewebsite-dun-eta.vercel.app',
        imageUrl: DEVELOPER_PROFILE.featuredRepoImages['E-commerce-website'] || '',
        featured: true,
        sortOrder: 1,
      },
    ];

    const insertProj = db.prepare(
      `INSERT INTO cms_projects (
        id, repo_name, title, description, language, category, status,
        features_json, challenges, solution, learning_outcomes, screenshots_json,
        github_url, live_url, image_url, featured, visible, sort_order, source, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'github', ?, ?)`
    );
    for (const p of featuredSeeds) {
      const meta = inferProjectMeta(p.repoName, p.language, p.liveUrl);
      insertProj.run(
        p.id,
        p.repoName,
        p.title,
        p.description,
        p.language,
        meta.category,
        meta.status,
        JSON.stringify(meta.features),
        meta.challenges,
        meta.solution,
        meta.learningOutcomes,
        JSON.stringify(p.imageUrl ? [p.imageUrl] : []),
        p.githubUrl,
        p.liveUrl,
        p.imageUrl,
        p.featured ? 1 : 0,
        p.sortOrder,
        now,
        now
      );
    }
  } else {
    // Enrich existing seeded projects that still have empty case study features
    const existingProjs = db.prepare('SELECT * FROM cms_projects').all() as Array<Record<string, unknown>>;
    const updateMeta = db.prepare(
      `UPDATE cms_projects
       SET category = ?, status = ?, features_json = ?, challenges = ?, solution = ?, learning_outcomes = ?, screenshots_json = ?
       WHERE id = ?`
    );
    const updateImg = db.prepare(
      'UPDATE cms_projects SET image_url = ?, screenshots_json = ? WHERE id = ?'
    );
    const deleteHiddenProj = db.prepare('DELETE FROM cms_projects WHERE id = ?');
    for (const row of existingProjs) {
      const repo = String(row.repo_name || row.title || '').trim();
      if (HIDDEN_REPO_NAMES.has(repo.toLowerCase())) {
        deleteHiddenProj.run(String(row.id));
        continue;
      }
      const currentImg = String(row.image_url || '').trim();
      const mappedImg = DEVELOPER_PROFILE.featuredRepoImages[repo] || '';
      const effectiveImg = currentImg || mappedImg;
      if (!currentImg && mappedImg) {
        updateImg.run(mappedImg, JSON.stringify([mappedImg]), String(row.id));
      }
      if (!row.features_json || row.features_json === '[]') {
        const lang = String(row.language || '');
        const live = String(row.live_url || '');
        const meta = inferProjectMeta(repo, lang, live);
        updateMeta.run(
          meta.category,
          meta.status,
          JSON.stringify(meta.features),
          meta.challenges,
          meta.solution,
          meta.learningOutcomes,
          JSON.stringify(effectiveImg ? [effectiveImg] : []),
          String(row.id)
        );
      }
    }
  }

  const blogCount = (
    db.prepare('SELECT COUNT(*) AS count FROM cms_blog_posts').get() as { count: number }
  ).count;
  if (blogCount === 0) {
    const insertBlog = db.prepare(
      `INSERT INTO cms_blog_posts (
        id, slug, title, category, excerpt, content, tags_json, code_snippet, code_language,
        reading_time_minutes, published, featured, cover_image, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const post of INITIAL_BLOG_POSTS) {
      insertBlog.run(
        post.id,
        post.slug,
        post.title,
        post.category,
        post.excerpt,
        post.content,
        JSON.stringify(post.tags),
        post.codeSnippet,
        post.codeLanguage,
        post.readingTimeMinutes,
        post.published ? 1 : 0,
        post.featured ? 1 : 0,
        post.coverImage,
        now,
        now
      );
    }
  }

  const kbCount = (
    db.prepare('SELECT COUNT(*) AS count FROM cms_chatbot_knowledge').get() as { count: number }
  ).count;
  if (kbCount === 0) {
    const insertKb = db.prepare(
      `INSERT INTO cms_chatbot_knowledge (id, topic, category, content, tags_json, enabled, priority, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const item of INITIAL_CHATBOT_KNOWLEDGE) {
      insertKb.run(
        item.id,
        item.topic,
        item.category,
        item.content,
        JSON.stringify(item.tags),
        item.enabled ? 1 : 0,
        item.priority,
        now
      );
    }
  } else {
    // Migrate persisted chatbot knowledge entries to remove Rehman, Karachi, and Pakistan
    const identitySeed = INITIAL_CHATBOT_KNOWLEDGE.find((k) => k.id === 'kb-identity');
    const hiringSeed = INITIAL_CHATBOT_KNOWLEDGE.find((k) => k.id === 'kb-hiring');
    for (const seed of [identitySeed, hiringSeed]) {
      if (!seed) continue;
      const existingKb = db
        .prepare('SELECT content, tags_json FROM cms_chatbot_knowledge WHERE id = ?')
        .get(seed.id) as { content: string; tags_json: string } | undefined;
      if (existingKb) {
        const lower = `${existingKb.content} ${existingKb.tags_json}`.toLowerCase();
        if (
          lower.includes('mahnoor rehman') ||
          lower.includes('karachi') ||
          lower.includes('pakistan')
        ) {
          db.prepare(
            'UPDATE cms_chatbot_knowledge SET content = ?, tags_json = ?, updated_at = ? WHERE id = ?'
          ).run(seed.content, JSON.stringify(seed.tags), now, seed.id);
        }
      }
    }
  }

  // Optional env-based one-time bootstrap if both ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD exist
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();
  if (envEmail && envPassword && envPassword.length >= 10) {
    const adminCount = (
      db.prepare('SELECT COUNT(*) AS count FROM admins').get() as {
        count: number;
      }
    ).count;
    if (adminCount === 0) {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.scryptSync(envPassword, salt, 64).toString('hex');
      db.prepare(
        'INSERT INTO admins (id, email, name, role, password_hash, password_salt, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
      ).run(
        crypto.randomUUID(),
        envEmail,
        'Mahnoor',
        'super_admin',
        hash,
        salt,
        now
      );
    }
  }

  // Migrate any persisted /src/assets/images/*.jpg references to optimized .webp assets
  db.prepare(
    "UPDATE cms_projects SET image_url = REPLACE(image_url, '.jpg', '.webp'), screenshots_json = REPLACE(screenshots_json, '.jpg', '.webp') WHERE image_url LIKE '/src/assets/images/%.jpg' OR screenshots_json LIKE '%/src/assets/images/%.jpg%'"
  ).run();
  db.prepare(
    "UPDATE cms_blog_posts SET cover_image = REPLACE(cover_image, '.jpg', '.webp') WHERE cover_image LIKE '/src/assets/images/%.jpg'"
  ).run();
  db.prepare(
    "UPDATE cms_kv SET value = REPLACE(value, '.jpg', '.webp') WHERE key = 'profile' AND value LIKE '%/src/assets/images/%.jpg%'"
  ).run();
}

seedInitialData();

function safeJsonArray<T = string>(raw: unknown): T[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getCmsProfile(): CmsProfile {
  const row = db
    .prepare('SELECT value FROM cms_kv WHERE key = ?')
    .get('profile') as { value: string } | undefined;
  if (!row) return DEFAULT_CMS_PROFILE;
  try {
    const parsed = JSON.parse(row.value) as Partial<CmsProfile>;
    return {
      ...DEFAULT_CMS_PROFILE,
      ...parsed,
      sectionVisibility: {
        ...DEFAULT_CMS_PROFILE.sectionVisibility,
        ...(parsed.sectionVisibility || {}),
      },
    };
  } catch {
    return DEFAULT_CMS_PROFILE;
  }
}

export function saveCmsProfile(profile: CmsProfile): CmsProfile {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run('profile', JSON.stringify(profile), now);
  return profile;
}

export function getSiteSettings(): SiteAdminSettings {
  const row = db
    .prepare('SELECT value FROM cms_kv WHERE key = ?')
    .get('settings') as { value: string } | undefined;
  if (!row) return DEFAULT_SITE_SETTINGS;
  try {
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...(JSON.parse(row.value) as Partial<SiteAdminSettings>),
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function saveSiteSettings(settings: SiteAdminSettings): SiteAdminSettings {
  const updated = {
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  db.prepare(
    `INSERT INTO cms_kv (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run('settings', JSON.stringify(updated), updated.updatedAt);
  return updated;
}

export function getCmsProjects(includeHidden = true): CmsProject[] {
  const sql = includeHidden
    ? 'SELECT * FROM cms_projects ORDER BY sort_order ASC, updated_at DESC'
    : 'SELECT * FROM cms_projects WHERE visible = 1 ORDER BY sort_order ASC, updated_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((row) => {
    const repoName = String(row.repo_name ?? '');
    const language = String(row.language ?? '');
    const liveUrl = String(row.live_url ?? '');
    const fallbackMeta = inferProjectMeta(repoName || String(row.title), language, liveUrl);
    const features = safeJsonArray<string>(row.features_json);
    const screenshots = safeJsonArray<string>(row.screenshots_json);
    return {
      id: String(row.id),
      repoName,
      title: String(row.title),
      description: String(row.description ?? ''),
      language,
      category: (String(row.category || fallbackMeta.category) as ProjectCategory),
      status: (String(row.status || fallbackMeta.status) as ProjectStatus),
      features: features.length > 0 ? features : fallbackMeta.features,
      challenges: String(row.challenges || fallbackMeta.challenges),
      solution: String(row.solution || fallbackMeta.solution),
      learningOutcomes: String(row.learning_outcomes || fallbackMeta.learningOutcomes),
      screenshots,
      githubUrl: String(row.github_url ?? ''),
      liveUrl,
      imageUrl: String(row.image_url ?? ''),
      featured: Number(row.featured) === 1,
      visible: Number(row.visible) === 1,
      sortOrder: Number(row.sort_order ?? 0),
      source: row.source === 'github' ? 'github' : 'custom',
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  });
}

export function getCmsSkillCategories(): CmsSkillCategory[] {
  const rows = db
    .prepare('SELECT * FROM cms_skill_categories ORDER BY sort_order ASC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    summary: String(row.summary ?? ''),
    icon: String(row.icon ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    items: safeJsonArray(row.items_json),
  }));
}

export function getCmsExperience(): CmsExperienceEntry[] {
  const rows = db
    .prepare('SELECT * FROM cms_experience ORDER BY sort_order ASC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    period: String(row.period),
    category: String(row.category) as CmsExperienceEntry['category'],
    title: String(row.title),
    organization: String(row.organization),
    description: String(row.description),
    highlights: safeJsonArray<string>(row.highlights_json),
    sortOrder: Number(row.sort_order ?? 0),
  }));
}

export function getCmsCertificates(): CmsCertificate[] {
  const rows = db
    .prepare('SELECT * FROM cms_certificates ORDER BY sort_order ASC, created_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    issuer: String(row.issuer),
    date: String(row.date ?? ''),
    credentialId: String(row.credential_id ?? ''),
    verifyUrl: String(row.verify_url ?? ''),
    imageUrl: String(row.image_url ?? ''),
    category: String(row.category ?? 'AI & Python'),
    description: String(row.description ?? ''),
    featured: Number(row.featured) === 1,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
  }));
}

export function getCmsBlogPosts(includeUnpublished = true): CmsBlogPost[] {
  const sql = includeUnpublished
    ? 'SELECT * FROM cms_blog_posts ORDER BY featured DESC, created_at DESC'
    : 'SELECT * FROM cms_blog_posts WHERE published = 1 ORDER BY featured DESC, created_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    category: String(row.category ?? 'Python & AI'),
    excerpt: String(row.excerpt ?? ''),
    content: String(row.content ?? ''),
    tags: safeJsonArray<string>(row.tags_json),
    codeSnippet: String(row.code_snippet ?? ''),
    codeLanguage: String(row.code_language ?? 'python'),
    readingTimeMinutes: Number(row.reading_time_minutes ?? 4),
    published: Number(row.published) === 1,
    featured: Number(row.featured) === 1,
    coverImage: String(row.cover_image ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export function getCmsChatbotKnowledge(onlyEnabled = false): CmsChatbotKnowledge[] {
  const sql = onlyEnabled
    ? 'SELECT * FROM cms_chatbot_knowledge WHERE enabled = 1 ORDER BY priority DESC, updated_at DESC'
    : 'SELECT * FROM cms_chatbot_knowledge ORDER BY priority DESC, updated_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    topic: String(row.topic),
    category: String(row.category ?? 'General'),
    content: String(row.content),
    tags: safeJsonArray<string>(row.tags_json),
    enabled: Number(row.enabled) === 1,
    priority: Number(row.priority ?? 5),
    updatedAt: String(row.updated_at),
  }));
}

export function getMediaAssets(): MediaAsset[] {
  const rows = db
    .prepare('SELECT * FROM media_assets ORDER BY created_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    id: String(row.id),
    filename: String(row.filename),
    url: String(row.url),
    originalName: String(row.original_name ?? ''),
    category: String(row.category ?? 'General'),
    altText: String(row.alt_text ?? ''),
    sizeBytes: Number(row.size_bytes ?? 0),
    mimeType: String(row.mime_type ?? 'image/png'),
    createdAt: String(row.created_at),
  }));
}
