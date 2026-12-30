import type { CmsSkillCategory, CmsSkillItem } from '../../types/cms';
import { SKILL_CATEGORIES } from '../../data/profile';
import { resolveDefaultSkillIcon } from '../../utils/skillIcons';

export type SkillDomainId = 'ai' | 'data' | 'frontend' | 'tools';
export type SkillFilterId = 'all' | SkillDomainId;

export interface SkillDomainMeta {
  id: SkillDomainId;
  title: string;
  shortLabel: string;
  lightHex: string;
  darkHex: string;
  glowLight: string;
  glowDark: string;
  dotClass: string;
  rowTintClass: string;
  accentBarClass: string;
  activePillClass: string;
  badgeClass: string;
}

export interface NormalizedSkill {
  uid: string;
  name: string;
  sphereLabel: string;
  domain: SkillDomainId;
  detail: string;
  bullets: string[];
  icon: string;
  tier: 'hero' | 'secondary' | 'tertiary';
}

export interface SkillCategoryCardData {
  meta: SkillDomainMeta;
  skills: NormalizedSkill[];
}

export const SKILL_DOMAIN_ORDER: SkillDomainId[] = [
  'ai',
  'data',
  'frontend',
  'tools',
];

export const SKILL_DOMAINS: Record<SkillDomainId, SkillDomainMeta> = {
  ai: {
    id: 'ai',
    title: 'AI & LLMs',
    shortLabel: 'AI & LLMs',
    lightHex: '#D94826', // WCAG AA on light background (coral family)
    darkHex: '#FF7D61',
    glowLight: 'rgba(255, 107, 74, 0.28)',
    glowDark: 'rgba(255, 107, 74, 0.42)',
    dotClass: 'bg-[#FF6B4A]',
    rowTintClass:
      'hover:bg-[#FF6B4A]/[0.07] dark:hover:bg-[#FF6B4A]/[0.12]',
    accentBarClass: 'bg-[#FF6B4A]',
    activePillClass:
      'border-[#FF6B4A]/60 bg-[#FF6B4A]/[0.08] text-[#B83214] ring-2 ring-[#FF6B4A]/25 dark:border-[#FF7D61]/60 dark:bg-[#FF6B4A]/15 dark:text-[#FFA28D] dark:ring-[#FF6B4A]/30',
    badgeClass:
      'bg-[#FF6B4A]/10 text-[#B83214] dark:bg-[#FF6B4A]/15 dark:text-[#FFA28D]',
  },
  data: {
    id: 'data',
    title: 'Python & Data',
    shortLabel: 'Python & Data',
    lightHex: '#0F766E', // WCAG AA deep teal
    darkHex: '#2DD4BF',
    glowLight: 'rgba(13, 148, 136, 0.26)',
    glowDark: 'rgba(20, 184, 166, 0.4)',
    dotClass: 'bg-[#0D9488] dark:bg-[#14B8A6]',
    rowTintClass:
      'hover:bg-[#0D9488]/[0.07] dark:hover:bg-[#14B8A6]/[0.12]',
    accentBarClass: 'bg-[#0D9488] dark:bg-[#14B8A6]',
    activePillClass:
      'border-[#0D9488]/60 bg-[#0D9488]/[0.08] text-[#0F766E] ring-2 ring-[#0D9488]/25 dark:border-[#2DD4BF]/60 dark:bg-[#14B8A6]/15 dark:text-[#5EEAD4] dark:ring-[#14B8A6]/30',
    badgeClass:
      'bg-[#0D9488]/10 text-[#0F766E] dark:bg-[#14B8A6]/15 dark:text-[#5EEAD4]',
  },
  frontend: {
    id: 'frontend',
    title: 'Frontend & 3D',
    shortLabel: 'Frontend & 3D',
    lightHex: '#B45309', // Deep WCAG AA Amber (replaces washed-out yellow)
    darkHex: '#FBBF24',
    glowLight: 'rgba(217, 119, 6, 0.24)',
    glowDark: 'rgba(245, 158, 11, 0.36)',
    dotClass: 'bg-[#D97706] dark:bg-[#F59E0B]',
    rowTintClass:
      'hover:bg-[#D97706]/[0.07] dark:hover:bg-[#F59E0B]/[0.12]',
    accentBarClass: 'bg-[#B45309] dark:bg-[#F59E0B]',
    activePillClass:
      'border-[#D97706]/60 bg-[#D97706]/[0.08] text-[#92400E] ring-2 ring-[#D97706]/25 dark:border-[#FBBF24]/60 dark:bg-[#F59E0B]/15 dark:text-[#FCD34D] dark:ring-[#F59E0B]/30',
    badgeClass:
      'bg-[#D97706]/10 text-[#92400E] dark:bg-[#F59E0B]/15 dark:text-[#FCD34D]',
  },
  tools: {
    id: 'tools',
    title: 'Languages, Backend & Tools',
    shortLabel: 'Languages, Backend & Tools',
    lightHex: '#334155', // High-contrast Slate
    darkHex: '#CBD5E1',
    glowLight: 'rgba(71, 85, 105, 0.24)',
    glowDark: 'rgba(148, 163, 184, 0.35)',
    dotClass: 'bg-[#475569] dark:bg-[#94A3B8]',
    rowTintClass:
      'hover:bg-slate-600/[0.06] dark:hover:bg-slate-400/[0.11]',
    accentBarClass: 'bg-[#475569] dark:bg-[#94A3B8]',
    activePillClass:
      'border-slate-500/60 bg-slate-500/[0.09] text-slate-900 ring-2 ring-slate-400/25 dark:border-slate-400/60 dark:bg-slate-400/15 dark:text-slate-100 dark:ring-slate-400/30',
    badgeClass:
      'bg-slate-200/80 text-slate-700 dark:bg-slate-400/15 dark:text-slate-200',
  },
};

function deriveBullets(skill: CmsSkillItem): string[] {
  if (skill.bullets && skill.bullets.length > 0) {
    return skill.bullets.slice(0, 3);
  }
  const detail = (skill.detail || '').trim();
  if (!detail) return ['Applied in real-world projects'];
  const parts = detail
    .split(/(?:,\s+and\s+|;\s+|\.\s+)/i)
    .map((p) => p.replace(/\.$/, '').trim())
    .filter((p) => p.length > 10);
  if (parts.length >= 2) {
    return parts.slice(0, 3).map((p) => p.charAt(0).toUpperCase() + p.slice(1));
  }
  return [detail];
}

function classifySkillDomain(name: string, catId: string): SkillDomainId {
  const lower = name.trim().toLowerCase();

  // Exact taxonomy matching user specification while preserving 100% of existing skills
  if (
    lower.includes('artificial intelligence') ||
    lower.includes('generative ai') ||
    lower.includes('prompt engineering') ||
    lower.includes('rag') ||
    lower.includes('chatbot') ||
    lower.includes('machine learning') ||
    lower.includes('deep learning') ||
    catId === 'ai'
  ) {
    return 'ai';
  }

  if (
    lower === 'python' ||
    lower === 'pandas' ||
    lower === 'numpy' ||
    lower.includes('jupyter') ||
    lower.includes('cleaning') ||
    lower === 'sql' ||
    lower.includes('rest api') ||
    catId === 'python-ecosystem'
  ) {
    return 'data';
  }

  if (
    lower.includes('html5') ||
    lower.includes('css3') ||
    lower.includes('react') ||
    lower.includes('next.js') ||
    lower.includes('tailwind') ||
    lower.includes('ui/ux') ||
    lower.includes('three.js') ||
    lower.includes('webgl') ||
    lower.includes('interactive 3d') ||
    lower.includes('gsap') ||
    catId === 'frontend' ||
    catId === '3d-creative'
  ) {
    return 'frontend';
  }

  return 'tools';
}

function resolveDisplayAndTier(
  rawName: string,
  domain: SkillDomainId
): { label: string; tier: 'hero' | 'secondary' | 'tertiary' } {
  const lower = rawName.trim().toLowerCase();

  if (lower.includes('generative ai')) {
    return { label: 'Generative AI', tier: 'hero' };
  }
  if (lower.includes('prompt engineering')) {
    return { label: 'Prompt Eng.', tier: 'hero' };
  }
  if (lower.includes('machine learning')) {
    return { label: 'ML & Deep Learning', tier: 'secondary' };
  }
  if (lower.includes('artificial intelligence')) {
    return { label: 'AI', tier: 'hero' };
  }
  if (lower.includes('chatbot')) {
    return { label: 'AI Chatbots', tier: 'secondary' };
  }
  if (lower.includes('rag')) {
    return { label: 'RAG', tier: 'hero' };
  }
  if (lower === 'python') return { label: 'Python', tier: 'hero' };
  if (lower === 'pandas') return { label: 'Pandas', tier: 'secondary' };
  if (lower === 'numpy') return { label: 'NumPy', tier: 'secondary' };
  if (lower.includes('jupyter')) return { label: 'Jupyter', tier: 'tertiary' };
  if (lower.includes('cleaning')) return { label: 'Data Cleaning', tier: 'tertiary' };
  if (lower.includes('rest api')) return { label: 'REST APIs', tier: 'tertiary' };
  if (lower === 'sql') return { label: 'SQL', tier: 'secondary' };
  if (lower === 'react.js') return { label: 'React', tier: 'secondary' };
  if (lower === 'next.js') return { label: 'Next.js', tier: 'secondary' };
  if (lower === 'tailwind css') return { label: 'Tailwind', tier: 'tertiary' };
  if (lower.includes('ui/ux')) return { label: 'UI/UX', tier: 'tertiary' };
  if (lower === 'three.js') return { label: 'Three.js', tier: 'secondary' };
  if (lower === 'webgl') return { label: 'WebGL', tier: 'tertiary' };
  if (lower.includes('interactive 3d')) return { label: '3D Web', tier: 'tertiary' };
  if (lower.includes('gsap')) return { label: 'GSAP', tier: 'tertiary' };
  if (lower.includes('javascript')) return { label: 'JavaScript', tier: 'secondary' };
  if (lower === 'typescript') return { label: 'TypeScript', tier: 'secondary' };
  if (lower === 'express.js') return { label: 'Express', tier: 'tertiary' };
  if (lower.includes('sqlite')) return { label: 'SQLite', tier: 'tertiary' };
  if (lower === 'node.js') return { label: 'Node.js', tier: 'secondary' };

  return {
    label: rawName,
    tier: domain === 'ai' ? 'secondary' : 'tertiary',
  };
}

function normalizeDisplayName(rawName: string): string {
  const lower = rawName.trim().toLowerCase();
  if (lower === 'rest api integration') return 'REST APIs';
  if (lower === 'javascript (es2023+)') return 'JavaScript';
  if (lower === 'express.js') return 'Express';
  if (lower === 'sqlite persistence') return 'SQLite';
  return rawName;
}

export function buildCategorizedSkills(
  cmsSkills?: CmsSkillCategory[]
): {
  cards: SkillCategoryCardData[];
  allSkills: NormalizedSkill[];
} {
  const source: CmsSkillCategory[] =
    cmsSkills && cmsSkills.length > 0
      ? cmsSkills
      : SKILL_CATEGORIES.map((cat, idx) => ({
          id: cat.id,
          title: cat.title,
          summary: cat.summary,
          icon: cat.icon,
          sortOrder: idx,
          items: cat.items.map((item) => ({
            name: item.name,
            detail: item.detail,
            bullets: item.bullets,
            level: item.level ?? 0,
            showProficiency: item.showProficiency ?? false,
            icon: item.icon ?? resolveDefaultSkillIcon(item.name, cat.id),
          })),
        }));

  const buckets: Record<SkillDomainId, NormalizedSkill[]> = {
    ai: [],
    data: [],
    frontend: [],
    tools: [],
  };
  const seen = new Set<string>();
  const flat: NormalizedSkill[] = [];

  for (const cat of source) {
    for (let i = 0; i < cat.items.length; i++) {
      const item = cat.items[i];
      const key = item.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const domain = classifySkillDomain(item.name, cat.id);
      const { label, tier } = resolveDisplayAndTier(item.name, domain);
      const displayName = normalizeDisplayName(item.name);

      const entry: NormalizedSkill = {
        uid: `${domain}::${cat.id}::${key}`,
        name: displayName,
        sphereLabel: label,
        domain,
        detail:
          item.detail || 'Applied engineering and interactive product craft.',
        bullets: deriveBullets(item),
        icon: item.icon || resolveDefaultSkillIcon(item.name, cat.id),
        tier,
      };
      buckets[domain].push(entry);
      flat.push(entry);
    }
  }

  // Sort each card cleanly to match the user's exact preferred ordering
  const PREFERRED_ORDER: Record<SkillDomainId, string[]> = {
    ai: [
      'artificial intelligence',
      'generative ai',
      'prompt engineering',
      'rag',
      'ai chatbots',
      'machine learning',
    ],
    data: [
      'python',
      'pandas',
      'numpy',
      'jupyter',
      'data cleaning',
      'sql',
      'rest api',
    ],
    frontend: [
      'html5',
      'css3',
      'react',
      'next.js',
      'tailwind',
      'ui/ux',
      'three.js',
      'webgl',
      'interactive 3d',
      'gsap',
    ],
    tools: [
      'javascript',
      'typescript',
      'node.js',
      'express',
      'sqlite',
      'git',
      'github',
      'vercel',
      'vite',
      'vs code',
    ],
  };

  const rankOf = (domain: SkillDomainId, name: string): number => {
    const lower = name.toLowerCase();
    const order = PREFERRED_ORDER[domain];
    const idx = order.findIndex((token) =>
      token === 'git' ? lower === 'git' : lower.includes(token)
    );
    return idx === -1 ? order.length : idx;
  };

  const cards = SKILL_DOMAIN_ORDER.map<SkillCategoryCardData>((domainId) => ({
    meta: SKILL_DOMAINS[domainId],
    skills: [...buckets[domainId]].sort(
      (a, b) => rankOf(domainId, a.name) - rankOf(domainId, b.name)
    ),
  }));

  return { cards, allSkills: flat };
}
