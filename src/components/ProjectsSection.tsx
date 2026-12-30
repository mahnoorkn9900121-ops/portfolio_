import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  AlertCircle,
  ExternalLink,
  GitFork,
  Github,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { DEVELOPER_PROFILE, HIDDEN_REPO_NAMES, inferProjectMeta } from '../data/profile';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import { trackConversionEvent } from '../services/api';
import type { CmsProject, ProjectCategory, ProjectStatus } from '../types/cms';
import type {
  GitHubErrorInfo,
  GitHubRepo,
  PortfolioPreferences,
  SortOption,
} from '../types/github';
import { InfiniteProjectCarousel } from './InfiniteProjectCarousel';
import { TiltCard } from './TiltCard';

gsap.registerPlugin(ScrollTrigger);

export interface EnrichedRepo extends GitHubRepo {
  customImageUrl?: string;
  cmsFeatured?: boolean;
  isCustom?: boolean;
  category?: ProjectCategory;
  status?: ProjectStatus;
  features?: string[];
  challenges?: string;
  solution?: string;
  learningOutcomes?: string;
  screenshots?: string[];
}

const CATEGORY_TABS: Array<'All' | ProjectCategory> = [
  'All',
  'AI Projects',
  'Python Projects',
  'Web Applications',
  'Data Analysis',
  'Full-Stack Applications',
  'Experimental Projects',
];

interface ProjectsSectionProps {
  repos: GitHubRepo[];
  cmsProjects?: CmsProject[];
  loading: boolean;
  error: GitHubErrorInfo | null;
  prefs: PortfolioPreferences;
  onUpdatePrefs: (
    updater: PortfolioPreferences | ((prev: PortfolioPreferences) => PortfolioPreferences)
  ) => void;
  onRetry: () => void;
  onSelectRepo: (repo: EnrichedRepo) => void;
  sessionId?: string;
  visitorId?: string;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  repos,
  cmsProjects,
  loading,
  error,
  prefs,
  onUpdatePrefs,
  onRetry,
  onSelectRepo,
  sessionId,
  visitorId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>('All');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('All');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const sectionRef = useRef<HTMLElement>(null);
  const { reducedMotion } = useMotionCapabilities();

  const handleInspectRepo = (repo: EnrichedRepo) => {
    trackConversionEvent({
      eventType: 'project_click',
      label: repo.name,
      sessionId,
      visitorId,
    }).catch(() => undefined);
    onSelectRepo(repo);
  };

  const mergedRepos = useMemo<EnrichedRepo[]>(() => {
    const cmsByRepo = new Map<string, CmsProject>();
    const customEntries: EnrichedRepo[] = [];

    if (cmsProjects && cmsProjects.length > 0) {
      cmsProjects.forEach((proj, idx) => {
        const key = (proj.repoName || proj.title || '').trim().toLowerCase();
        if (HIDDEN_REPO_NAMES.has(key)) return;
        if (proj.repoName) {
          cmsByRepo.set(proj.repoName.toLowerCase(), proj);
        } else if (proj.visible) {
          const inferred = inferProjectMeta(
            proj.title,
            proj.language || 'Web',
            proj.liveUrl || ''
          );
          customEntries.push({
            id: -(idx + 1),
            name: proj.title,
            full_name: `custom/${proj.title}`,
            description: proj.description,
            html_url: proj.githubUrl || DEVELOPER_PROFILE.githubUrl,
            homepage: proj.liveUrl || null,
            language: proj.language || 'Web',
            stargazers_count: 0,
            watchers_count: 0,
            forks_count: 0,
            open_issues_count: 0,
            topics: [],
            fork: false,
            archived: false,
            default_branch: 'main',
            size: 0,
            created_at: proj.createdAt,
            updated_at: proj.updatedAt,
            pushed_at: proj.updatedAt,
            customImageUrl: proj.imageUrl,
            cmsFeatured: proj.featured,
            isCustom: true,
            category: proj.category || inferred.category,
            status: proj.status || inferred.status,
            features: proj.features?.length ? proj.features : inferred.features,
            challenges: proj.challenges || inferred.challenges,
            solution: proj.solution || inferred.solution,
            learningOutcomes: proj.learningOutcomes || inferred.learningOutcomes,
            screenshots: proj.screenshots || [],
          });
        }
      });
    }

    const enrichedGithub: EnrichedRepo[] = [];
    for (const r of repos) {
      if (HIDDEN_REPO_NAMES.has(r.name.trim().toLowerCase())) continue;
      const override = cmsByRepo.get(r.name.toLowerCase());
      if (override && !override.visible) continue;
      const inferred = inferProjectMeta(
        r.name,
        override?.language || r.language || '',
        override?.liveUrl || r.homepage || ''
      );
      enrichedGithub.push({
        ...r,
        name: override?.title || r.name,
        description: override?.description || r.description,
        homepage: override?.liveUrl || r.homepage,
        html_url: override?.githubUrl || r.html_url,
        language: override?.language || r.language,
        customImageUrl:
          override?.imageUrl || DEVELOPER_PROFILE.featuredRepoImages[r.name],
        cmsFeatured: override?.featured ?? false,
        isCustom: false,
        category: override?.category || inferred.category,
        status: override?.status || inferred.status,
        features: override?.features?.length ? override.features : inferred.features,
        challenges: override?.challenges || inferred.challenges,
        solution: override?.solution || inferred.solution,
        learningOutcomes: override?.learningOutcomes || inferred.learningOutcomes,
        screenshots: override?.screenshots || [],
      });
    }

    return [...customEntries, ...enrichedGithub];
  }, [repos, cmsProjects]);

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>();
    for (const r of mergedRepos) {
      if (r.language) langs.add(r.language);
    }
    return ['All', ...Array.from(langs).sort()];
  }, [mergedRepos]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of mergedRepos) {
      if (r.category) {
        counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
      }
    }
    return counts;
  }, [mergedRepos]);

  const featuredRepos = useMemo(() => {
    const picks: EnrichedRepo[] = [];
    const seenIds = new Set<number>();

    const addUnique = (repo: EnrichedRepo | undefined) => {
      if (!repo || seenIds.has(repo.id)) return;
      seenIds.add(repo.id);
      picks.push(repo);
    };

    mergedRepos.filter((r) => r.cmsFeatured).forEach(addUnique);

    const byName = new Map(mergedRepos.map((r) => [r.name, r]));
    for (const name of DEVELOPER_PROFILE.featuredRepoNames) {
      addUnique(byName.get(name));
    }

    if (picks.length < 6) {
      const remaining = [...mergedRepos].sort(
        (a, b) =>
          Number(Boolean(b.homepage)) - Number(Boolean(a.homepage)) ||
          b.stargazers_count - a.stargazers_count ||
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
      for (const repo of remaining) {
        addUnique(repo);
        if (picks.length >= 6) break;
      }
    }

    return picks.slice(0, 6);
  }, [mergedRepos]);

  const filteredRepos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matches = mergedRepos.filter((repo) => {
      if (prefs.showOnlyLiveDemos && (!repo.homepage || !repo.homepage.trim())) {
        return false;
      }
      if (selectedCategory !== 'All' && repo.category !== selectedCategory) {
        return false;
      }
      if (selectedLanguage !== 'All' && repo.language !== selectedLanguage) {
        return false;
      }
      if (query) {
        const haystack = `${repo.name} ${repo.description ?? ''} ${repo.language ?? ''} ${
          repo.category ?? ''
        } ${repo.topics?.join(' ') ?? ''}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      switch (prefs.defaultSort) {
        case 'stars':
          return (
            b.stargazers_count - a.stargazers_count ||
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
          );
        case 'created':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'name':
          return a.name.localeCompare(b.name);
        case 'updated':
        default:
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
    });
  }, [
    mergedRepos,
    searchQuery,
    selectedCategory,
    selectedLanguage,
    prefs.showOnlyLiveDemos,
    prefs.defaultSort,
  ]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [filteredRepos.length, prefs.viewMode, loading]);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || filteredRepos.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-project-card]', {
        y: 22,
        opacity: 0,
        duration: 0.5,
        stagger: 0.045,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-projects-grid]',
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [reducedMotion, prefs.viewMode, filteredRepos.length]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLanguage('All');
    onUpdatePrefs((prev) => ({
      ...prev,
      showOnlyLiveDemos: false,
      defaultSort: 'updated',
    }));
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative overflow-hidden border-b border-slate-200/90 py-16 dark:border-sky-500/15 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 left-1/2 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-sky-400/10 blur-3xl dark:bg-[#0284C7]/12"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0369A1] dark:text-[#38BDF8]">
            03. Open Source &amp; Deployments
          </p>
          <h2 className="text-balance-heading mt-2 font-display text-[clamp(1.875rem,5vw,3rem)] font-bold leading-tight tracking-tight text-[#0F172A] dark:text-white">
            Projects &amp; Case Studies
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Live public repositories synced directly from GitHub, organized by AI, Python, Data Analysis, Web, and Experimental engineering tracks.
          </p>
          <div aria-hidden="true" className="neural-section-line mx-auto mt-4 opacity-80" />
          {!loading && mergedRepos.length > 0 && (
            <p className="mt-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
              Showing {filteredRepos.length} of {mergedRepos.length} repositories
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50/80 p-5 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
              <div>
                <p className="text-sm font-semibold">Unable to load GitHub repositories</p>
                <p className="mt-1 text-sm opacity-90">{error.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Sync</span>
            </button>
          </div>
        )}

        {/* Featured 3D Seamless Infinite Carousel */}
        {!loading && !error && featuredRepos.length > 0 && (
          <InfiniteProjectCarousel
            items={featuredRepos}
            onSelectRepo={handleInspectRepo}
            brokenImages={brokenImages}
            onImageError={(repoName) =>
              setBrokenImages((prev) => ({ ...prev, [repoName]: true }))
            }
          />
        )}

        {/* Project Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter projects by category"
          className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
        >
          {CATEGORY_TABS.map((cat) => {
            const active = selectedCategory === cat;
            const count =
              cat === 'All' ? mergedRepos.length : categoryCounts.get(cat) ?? 0;
            if (cat !== 'All' && count === 0 && mergedRepos.length > 0) return null;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#0284C7] bg-[#0284C7] text-white dark:border-[#0EA5E9] dark:bg-[#0EA5E9]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0C121E] dark:text-slate-300 dark:hover:border-[#38BDF8]/40 dark:hover:text-white'
                }`}
              >
                <span>{cat}</span>
                {mergedRepos.length > 0 && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/95' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search, Filter, Sort & View Controls Toolbar */}
        <div className="studio-card mt-5 space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-md">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search repositories by name, category, or language..."
                aria-label="Search GitHub repositories"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pr-10 pl-10 text-base text-[#0F172A] placeholder:text-slate-500 focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-sky-500/20 dark:bg-[#06090F] dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#38BDF8] sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:bg-slate-200 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-[#131D2E] dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-pressed={prefs.showOnlyLiveDemos}
                onClick={() =>
                  onUpdatePrefs((prev) => ({
                    ...prev,
                    showOnlyLiveDemos: !prev.showOnlyLiveDemos,
                  }))
                }
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  prefs.showOnlyLiveDemos
                    ? 'border-[#0284C7] bg-[#0284C7] text-white dark:border-[#0EA5E9] dark:bg-[#0EA5E9]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#06090F] dark:text-slate-300 dark:hover:bg-[#131D2E]'
                }`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Live Demos Only</span>
              </button>

              <label className="sr-only" htmlFor="repo-sort-select">
                Sort repositories
              </label>
              <select
                id="repo-sort-select"
                value={prefs.defaultSort}
                onChange={(e) =>
                  onUpdatePrefs((prev) => ({
                    ...prev,
                    defaultSort: e.target.value as SortOption,
                  }))
                }
                className="h-10 min-w-0 max-w-full flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#06090F] dark:text-white dark:focus:border-[#38BDF8] sm:flex-none"
              >
                <option value="updated">Sort: Recently Updated</option>
                <option value="created">Sort: Newest Created</option>
                <option value="stars">Sort: Most Starred</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>

              <div
                role="group"
                aria-label="Repository layout view"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-sky-500/20 dark:bg-[#06090F]"
              >
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={prefs.viewMode === 'grid'}
                  onClick={() =>
                    onUpdatePrefs((prev) => ({ ...prev, viewMode: 'grid' }))
                  }
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                    prefs.viewMode === 'grid'
                      ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#131D2E] dark:text-white'
                      : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={prefs.viewMode === 'list'}
                  onClick={() =>
                    onUpdatePrefs((prev) => ({ ...prev, viewMode: 'list' }))
                  }
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                    prefs.viewMode === 'list'
                      ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#131D2E] dark:text-white'
                      : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {availableLanguages.length > 1 && (
            <div
              role="tablist"
              aria-label="Filter repositories by programming language"
              className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-3 dark:border-sky-500/15"
            >
              {availableLanguages.map((lang) => {
                const active = selectedLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedLanguage(lang)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0284C7] text-white dark:bg-[#0EA5E9] dark:text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#0C121E] dark:text-slate-300 dark:hover:bg-[#131D2E]'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading && repos.length === 0 && (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={`skeleton-${index}`}
                className="studio-card h-52 animate-pulse rounded-2xl p-6"
              >
                <div className="h-4 w-28 rounded bg-slate-200 dark:bg-sky-950/50" />
                <div className="mt-3 h-6 w-48 rounded bg-slate-200 dark:bg-sky-950/50" />
                <div className="mt-4 h-4 w-full rounded bg-slate-100 dark:bg-[#0C121E]" />
                <div className="mt-2 h-4 w-3/4 rounded bg-slate-100 dark:bg-[#0C121E]" />
              </div>
            ))}
          </div>
        )}

        {!loading && !error && filteredRepos.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-sky-500/25 dark:bg-[#0C121E]">
            <p className="font-display text-lg font-semibold text-[#0F172A] dark:text-white">
              No matching repositories found
            </p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Try clearing your search term or switching off the active filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:hover:bg-[#0284C7]"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {filteredRepos.length > 0 && (
          <div
            data-projects-grid
            className={`mt-8 ${
              prefs.viewMode === 'grid'
                ? 'grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'
                : 'studio-card flex flex-col divide-y divide-slate-200 rounded-2xl dark:divide-sky-500/15'
            }`}
          >
            {filteredRepos.map((repo) => {
              const hasLive = Boolean(repo.homepage && repo.homepage.trim());
              const updatedLabel = new Date(repo.updated_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              if (prefs.viewMode === 'list') {
                return (
                  <article
                    key={repo.id}
                    data-project-card
                    className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50 dark:hover:bg-[#0F172A] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-medium text-[#0369A1] dark:text-[#7DD3FC]">
                          {repo.category || 'Project'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{repo.language || 'Repository'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{updatedLabel}</span>
                        {hasLive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-teal-700 dark:text-teal-400">
                              Live Demo
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1 font-display text-lg font-semibold text-[#0F172A] dark:text-white">
                        <button
                          type="button"
                          onClick={() => handleInspectRepo(repo)}
                          className="text-left transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]"
                        >
                          {repo.name}
                        </button>
                      </h3>

                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        {repo.description?.trim() ||
                          'Public GitHub repository — source code and commit history available.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="mr-2 inline-flex items-center gap-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3.5 w-3.5" />
                          {repo.stargazers_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="h-3.5 w-3.5" />
                          {repo.forks_count}
                        </span>
                      </span>

                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:border-sky-500/35 dark:hover:bg-[#132036] whitespace-nowrap"
                      >
                        <Github className="h-3.5 w-3.5" />
                        <span>GitHub</span>
                      </a>

                      {hasLive && (
                        <a
                          href={repo.homepage!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:hover:bg-[#0284C7] whitespace-nowrap"
                        >
                          <span>Demo</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              }

              const cardImage =
                repo.customImageUrl || DEVELOPER_PROFILE.featuredRepoImages[repo.name];
              const techList = [
                repo.category || 'Project',
                repo.language || 'Web',
              ].join(' · ');

              return (
                <TiltCard key={repo.id} className="rounded-2xl" maxTiltDeg={4.5}>
                  <article
                    data-project-card
                    className="studio-card group flex h-full flex-col overflow-hidden rounded-2xl transition-colors hover:border-[#0EA5E9]/55"
                  >
                    <button
                      type="button"
                      onClick={() => handleInspectRepo(repo)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left dark:bg-[#0C121E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0EA5E9]"
                    >
                      {cardImage && !brokenImages[repo.name] ? (
                        <img
                          src={cardImage}
                          alt={`Preview for ${repo.name}`}
                          width={760}
                          height={568}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [repo.name]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-sky-50 via-white to-teal-50 p-5 transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:from-[#0C1422] dark:via-[#0F172A] dark:to-[#0C2233]">
                          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                            <span className="font-mono uppercase tracking-wider">
                              {repo.language || 'Repository'}
                            </span>
                            <span className="font-mono tabular-nums">{updatedLabel}</span>
                          </div>
                          <div>
                            <p className="truncate font-display text-lg font-bold text-[#0F172A] dark:text-white">
                              {repo.name}
                            </p>
                          </div>
                        </div>
                      )}
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                          <span className="truncate font-medium text-[#0369A1] dark:text-[#7DD3FC]">
                            {techList}
                          </span>

                          <div className="flex items-center gap-2.5 font-mono tabular-nums shrink-0">
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3.5 w-3.5" />
                              {repo.stargazers_count}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <GitFork className="h-3.5 w-3.5" />
                              {repo.forks_count}
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-2.5 font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
                          <button
                            type="button"
                            onClick={() => handleInspectRepo(repo)}
                            className="text-left transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8] focus-visible:outline-none focus-visible:underline"
                          >
                            {repo.name}
                          </button>
                        </h3>

                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {repo.description?.trim() ||
                            'Public GitHub repository — source code and commit history available on GitHub.'}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4 dark:border-sky-500/15">
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:border-sky-500/35 dark:hover:bg-[#132036] whitespace-nowrap"
                        >
                          <Github className="h-3.5 w-3.5" />
                          <span>Source Code</span>
                        </a>

                        {hasLive && (
                          <a
                            href={repo.homepage!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:hover:bg-[#0284C7] whitespace-nowrap"
                          >
                            <span>Live Demo</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => handleInspectRepo(repo)}
                          className="ml-auto inline-flex min-h-[38px] items-center px-2 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0284C7] dark:text-slate-400 dark:hover:text-[#38BDF8] whitespace-nowrap"
                        >
                          Case Study
                        </button>
                      </div>
                    </div>
                  </article>
                </TiltCard>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
