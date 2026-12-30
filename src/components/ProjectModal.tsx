import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  GitFork,
  Github,
  Lightbulb,
  Sparkles,
  Star,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEVELOPER_PROFILE, inferProjectMeta } from '../data/profile';
import { fetchRepoLanguages } from '../services/github';
import type { EnrichedRepo } from './ProjectsSection';

interface ProjectModalProps {
  repo: EnrichedRepo | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ repo, onClose }) => {
  const [languages, setLanguages] = useState<Record<string, number> | null>(null);
  const [loadingLangs, setLoadingLangs] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setActiveImageIdx(0);
    if (!repo || repo.isCustom || repo.id < 0) {
      setLanguages(null);
      setLoadingLangs(false);
      return;
    }

    const controller = new AbortController();
    setLoadingLangs(true);
    fetchRepoLanguages(repo.name, controller.signal)
      .then((data) => setLanguages(data))
      .catch(() => setLanguages(null))
      .finally(() => setLoadingLangs(false));

    return () => controller.abort();
  }, [repo]);

  useEffect(() => {
    if (!repo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [repo, onClose]);

  const galleryImages = useMemo(() => {
    if (!repo) return [];
    const primary = repo.customImageUrl || DEVELOPER_PROFILE.featuredRepoImages[repo.name];
    const extra = Array.isArray(repo.screenshots) ? repo.screenshots : [];
    return Array.from(new Set([primary, ...extra].filter((u): u is string => Boolean(u && u.trim()))));
  }, [repo]);

  if (!repo) return null;

  const hasHomepage = typeof repo.homepage === 'string' && repo.homepage.trim().length > 0;
  const fallbackMeta = inferProjectMeta(
    repo.name,
    repo.language || '',
    repo.homepage || ''
  );
  const category = repo.category || fallbackMeta.category;
  const status = repo.status || fallbackMeta.status;
  const features = repo.features?.length ? repo.features : fallbackMeta.features;
  const challenges = repo.challenges || fallbackMeta.challenges;
  const solution = repo.solution || fallbackMeta.solution;
  const learningOutcomes = repo.learningOutcomes || fallbackMeta.learningOutcomes;

  const activePreviewImg = galleryImages[activeImageIdx] || galleryImages[0];

  const totalBytes = languages
    ? Object.values(languages).reduce((sum, val) => sum + val, 0)
    : 0;

  const languageEntries =
    languages && totalBytes > 0
      ? Object.entries(languages)
          .sort((a, b) => b[1] - a[1])
          .map(([name, bytes]) => ({
            name,
            percent: Math.round((bytes / totalBytes) * 1000) / 10,
          }))
      : [];

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#06090F]/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="studio-card relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6 shadow-2xl sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-[#0369A1] dark:text-[#7DD3FC]">
                  {category}
                </span>
                <span aria-hidden="true">·</span>
                <span className={status === 'Live' ? 'text-teal-700 dark:text-teal-400 font-semibold' : ''}>
                  {status}
                </span>
                <span aria-hidden="true">·</span>
                <span>{repo.full_name}</span>
              </div>
              <h3
                id="project-modal-title"
                className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl"
              >
                {repo.name}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-sky-300 hover:bg-slate-100 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-sky-500/35 dark:hover:bg-white/[0.08] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {activePreviewImg && (
            <div className="mt-6 space-y-2.5">
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-sky-500/20">
                <img
                  src={activePreviewImg}
                  alt={`Preview presentation for ${repo.name}`}
                  width={760}
                  height={568}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-56 w-full object-cover sm:h-72"
                />
              </div>

              {galleryImages.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`h-12 w-20 overflow-hidden rounded-lg border transition-all ${
                        idx === activeImageIdx
                          ? 'border-[#0EA5E9] ring-2 ring-[#0EA5E9]/40'
                          : 'border-slate-200 opacity-70 hover:opacity-100 dark:border-white/10'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`Screenshot ${idx + 1}`}
                        width={80}
                        height={48}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <p className="mt-6 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {repo.description?.trim() ||
              'Public repository hosted on GitHub. Inspect the live source code, commit history, and project structure directly on GitHub.'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 border-y border-slate-200 py-4 dark:border-white/10 sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Primary Language</p>
              <p className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">
                {repo.language || 'Unclassified'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Stars &amp; Forks</p>
              <p className="mt-1 flex items-center gap-3 font-mono text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 text-[#0EA5E9]" />
                  {repo.stargazers_count}
                </span>
                <span className="inline-flex items-center gap-1">
                  <GitFork className="h-3.5 w-3.5 text-[#0EA5E9]" />
                  {repo.forks_count}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Default Branch</p>
              <p className="mt-1 flex items-center gap-1 font-mono text-sm font-semibold text-slate-950 dark:text-white">
                <GitBranch className="h-3.5 w-3.5 text-[#0EA5E9]" />
                {repo.default_branch}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Updated</p>
              <p className="mt-1 flex items-center gap-1 font-mono text-sm font-semibold tabular-nums text-slate-950 dark:text-white">
                <Calendar className="h-3.5 w-3.5 text-[#0EA5E9]" />
                {new Date(repo.updated_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {/* Structured Case Study Sections */}
          <div className="mt-6 space-y-5">
            {features.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-sky-500/15 dark:bg-[#0B111C]">
                <h4 className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                  <span>Key Features &amp; Capabilities</span>
                </h4>
                <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0EA5E9]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0B111C]">
                <h4 className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  <Wrench className="h-4 w-4 text-[#0EA5E9]" />
                  <span>Challenges Faced</span>
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                  {challenges}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0B111C]">
                <h4 className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  <Sparkles className="h-4 w-4 text-[#14B8A6]" />
                  <span>Solution &amp; Architecture</span>
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                  {solution}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-200/90 bg-sky-50/70 p-4 dark:border-sky-500/20 dark:bg-[#0E1A2A]">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                <Lightbulb className="h-4 w-4 text-[#0EA5E9]" />
                <span>Learning Outcomes</span>
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                {learningOutcomes}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-xs font-semibold tracking-wide text-[#0369A1] dark:text-[#7DD3FC]">
              Repository Language Breakdown
            </h4>
            {loadingLangs ? (
              <div className="mt-3 h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-white/10" />
            ) : languageEntries.length > 0 ? (
              <div className="mt-3 space-y-2.5">
                {languageEntries.map((lang) => (
                  <div key={lang.name} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-950 dark:text-white">
                        {lang.name}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                        {lang.percent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#2DD4BF]"
                        style={{ width: `${Math.max(lang.percent, 4)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {repo.language
                  ? `Primary language detected by GitHub: ${repo.language}`
                  : 'No language byte statistics reported by GitHub for this repository.'}
              </p>
            )}
          </div>

          {repo.topics && repo.topics.length > 0 && (
            <div className="mt-5 text-xs text-slate-600 dark:text-slate-400">
              Topics: {repo.topics.join(' · ')}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
            <a
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:border-sky-300 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:hover:border-sky-500/35 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0"
            >
              <Github className="h-4 w-4" />
              <span>View on GitHub</span>
            </a>

            {hasHomepage && (
              <a
                href={repo.homepage!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7] whitespace-nowrap shrink-0"
              >
                <span>Open Live Demo</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
