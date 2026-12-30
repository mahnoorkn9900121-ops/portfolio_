import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, X } from 'lucide-react';
import type { ThemeMode } from '../hooks/useLocalStorage';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import type { CmsSkillCategory } from '../types/cms';
import { renderSkillIcon } from '../utils/skillIcons';
import { playClickSound } from '../utils/soundEffects';
import { SkillsWordSphere } from './SkillsWordSphere';
import {
  buildCategorizedSkills,
  SKILL_DOMAIN_ORDER,
  SKILL_DOMAINS,
  type SkillFilterId,
} from './skills/skillsData';

gsap.registerPlugin(ScrollTrigger);

interface SkillsSectionProps {
  skills?: CmsSkillCategory[];
  theme?: ThemeMode;
}

const NOISE_SVG_DATA =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills,
  theme = 'light',
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { reducedMotion } = useMotionCapabilities();

  const [activeFilter, setActiveFilter] = useState<SkillFilterId>('all');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [hoveredUid, setHoveredUid] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    uid: string;
    nonce: number;
  } | null>(null);
  const nonceRef = useRef(0);

  const { cards, allSkills } = useMemo(
    () => buildCategorizedSkills(skills),
    [skills]
  );

  const selectedSkill = useMemo(
    () => allSkills.find((s) => s.uid === selectedUid) ?? null,
    [allSkills, selectedUid]
  );

  const filterPills = useMemo(
    () => [
      { id: 'all' as SkillFilterId, label: 'All', count: allSkills.length },
      ...SKILL_DOMAIN_ORDER.map((id) => ({
        id: id as SkillFilterId,
        label: SKILL_DOMAINS[id].shortLabel,
        count: cards.find((c) => c.meta.id === id)?.skills.length ?? 0,
      })),
    ],
    [allSkills.length, cards]
  );

  const handleSelectSkill = useCallback((uid: string) => {
    playClickSound();
    setSelectedUid(uid);
    nonceRef.current += 1;
    setFocusRequest({ uid, nonce: nonceRef.current });
  }, []);

  const handleFilterClick = useCallback((id: SkillFilterId) => {
    playClickSound();
    setActiveFilter(id);
  }, []);

  // Keyboard Escape closes selected detail popover
  useEffect(() => {
    if (!selectedUid) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedUid(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedUid]);

  // GSAP ScrollTrigger choreography: sphere bloom + staggered pills & glass cards
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-skills-orb]', {
        scale: 0.85,
        opacity: 0,
        filter: 'blur(12px)',
        duration: 0.9,
        ease: 'power3.out',
        clearProps: 'transform,opacity,filter',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('[data-skills-pill]', {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-skills-pills]',
          start: 'top 88%',
          once: true,
        },
      });

      gsap.from('[data-skills-card]', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-skills-grid]',
          start: 'top 86%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const isDark = theme === 'dark';

  return (
    <section
      id="skills"
      ref={sectionRef}
      aria-label="Technical Skills"
      className="relative overflow-x-clip border-b border-slate-200/80 py-16 text-slate-900 transition-colors dark:border-white/10 dark:text-white sm:py-22"
      style={{
        background: isDark
          ? 'linear-gradient(155deg, #070B14 0%, #0B1120 48%, #0F172A 100%)'
          : 'linear-gradient(155deg, #FAF9F7 0%, #FFFFFF 48%, #F1F5F9 100%)',
      }}
    >
      {/* Subtle outer-corner drifting ambient aurora blobs (kept clear of center orb text) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#FF6B4A]/[0.07] blur-3xl dark:bg-[#FF6B4A]/[0.09] ${
          reducedMotion ? '' : 'animate-skills-aurora-a'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/3 -right-28 h-96 w-96 rounded-full bg-[#0D9488]/[0.08] blur-3xl dark:bg-[#14B8A6]/[0.1] ${
          reducedMotion ? '' : 'animate-skills-aurora-b'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#D97706]/[0.055] blur-3xl dark:bg-[#F59E0B]/[0.06] ${
          reducedMotion ? '' : 'animate-skills-aurora-a'
        }`}
      />

      {/* Ultra-subtle tactile grain overlay (opacity: 0.03) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.04]"
        style={{ backgroundImage: NOISE_SVG_DATA, backgroundSize: '180px 180px' }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Compact Editorial Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            02. Technical Stack
          </p>
          <h2 className="text-balance-heading mt-2 font-display text-[clamp(1.85rem,4.5vw,2.75rem)] font-bold tracking-tight text-slate-900 dark:text-white">
            Skills &amp; Capabilities
          </h2>
        </div>

        {/* 1. Interactive Collision-Free 3D Skill Sphere */}
        <div data-skills-orb className="mt-2 sm:mt-4">
          <SkillsWordSphere
            skills={allSkills}
            theme={theme}
            reducedMotion={reducedMotion}
            activeFilter={activeFilter}
            selectedUid={selectedUid}
            highlightedUid={hoveredUid}
            focusRequest={focusRequest}
            onSelectSkill={handleSelectSkill}
            onHoverSkill={setHoveredUid}
          />
        </div>

        {/* 2. Hint + Interactive Glassmorphic Category Filter Pills */}
        <p className="mt-1 text-center font-mono text-xs text-slate-500 dark:text-slate-400">
          Drag to spin · Click a category to filter
        </p>

        <div
          data-skills-pills
          role="group"
          aria-label="Filter skills by category"
          className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
        >
          {filterPills.map((pill) => {
            const isActive = activeFilter === pill.id;
            const domainMeta =
              pill.id === 'all' ? null : SKILL_DOMAINS[pill.id];

            return (
              <button
                key={pill.id}
                data-skills-pill
                type="button"
                aria-pressed={isActive}
                onClick={() => handleFilterClick(pill.id)}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-xs backdrop-blur-md transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                  isActive
                    ? domainMeta
                      ? domainMeta.activePillClass
                      : 'border-slate-900/70 bg-slate-900 text-white ring-2 ring-slate-900/15 dark:border-white/70 dark:bg-white dark:text-slate-900 dark:ring-white/25'
                    : 'border-slate-200/80 bg-white/70 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-900/55 dark:text-slate-300 dark:hover:border-white/25 dark:hover:bg-slate-900/80'
                }`}
              >
                {domainMeta && (
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${domainMeta.dotClass}`}
                  />
                )}
                <span>{pill.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isActive
                      ? 'opacity-85'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Skill Detail Card (smooth contextual reveal on click) */}
        {selectedSkill && (
          <div className="mx-auto mt-7 max-w-xl rounded-2xl border border-slate-200/80 bg-white/85 p-5 shadow-md backdrop-blur-md transition-all dark:border-white/15 dark:bg-slate-900/80">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-white/10 dark:bg-slate-800">
                  {renderSkillIcon(selectedSkill.icon, 'h-5 w-5')}
                </span>
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {SKILL_DOMAINS[selectedSkill.domain].title}
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {selectedSkill.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUid(null)}
                aria-label="Close skill detail"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {selectedSkill.bullets.map((pt, i) => (
                <li
                  key={`${selectedSkill.uid}-detail-${i}`}
                  className="flex items-start gap-2"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
                      SKILL_DOMAINS[selectedSkill.domain].dotClass
                    }`}
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Smooth Visual Bridge Divider between 3D Orb & Categorized Cards */}
        <div
          aria-hidden="true"
          className="mx-auto mt-10 mb-8 flex max-w-md items-center gap-3 sm:mt-12 sm:mb-10"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300/80 to-slate-300 dark:via-slate-600/60 dark:to-slate-600" />
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
            Skill Directory · {allSkills.length}
          </span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-slate-300/80 to-slate-300 dark:via-slate-600/60 dark:to-slate-600" />
        </div>

        {/* 3. Categorized Premium Glassmorphic Skills Grid (4 Cards) */}
        <div
          data-skills-grid
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {cards.map(({ meta, skills: groupSkills }) => {
            const isDimmed = activeFilter !== 'all' && activeFilter !== meta.id;
            const isHighlightedCard = activeFilter === meta.id;

            return (
              <div
                key={meta.id}
                data-skills-card
                className={`flex flex-col rounded-2xl border bg-white/70 p-5 shadow-sm backdrop-blur-md transition-all duration-300 dark:bg-slate-900/60 ${
                  isDimmed
                    ? 'scale-[0.98] border-slate-200/50 opacity-35 dark:border-white/5'
                    : isHighlightedCard
                    ? 'border-slate-300/90 opacity-100 shadow-md ring-1 ring-slate-200/80 dark:border-white/25 dark:ring-white/15'
                    : 'border-slate-200/70 opacity-100 hover:border-slate-300/90 hover:shadow-md dark:border-white/10 dark:hover:border-white/20'
                }`}
              >
                {/* Card Header with dot, title & skill count badge */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-200/75 pb-3.5 dark:border-white/10">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`}
                    />
                    <h3 className="truncate font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                      {meta.title}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${meta.badgeClass}`}
                  >
                    {groupSkills.length}
                  </span>
                </div>

                {/* Interactive Cross-Highlighted Skill Rows */}
                <ul className="mt-3 flex flex-1 flex-col gap-0.5">
                  {groupSkills.map((skill) => {
                    const isRowActive =
                      hoveredUid === skill.uid || selectedUid === skill.uid;

                    return (
                      <li key={skill.uid}>
                        <button
                          type="button"
                          onPointerEnter={() => setHoveredUid(skill.uid)}
                          onPointerLeave={() =>
                            setHoveredUid((prev) =>
                              prev === skill.uid ? null : prev
                            )
                          }
                          onFocus={() => setHoveredUid(skill.uid)}
                          onBlur={() =>
                            setHoveredUid((prev) =>
                              prev === skill.uid ? null : prev
                            )
                          }
                          onClick={() => handleSelectSkill(skill.uid)}
                          className={`group relative flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                            meta.rowTintClass
                          } ${
                            isRowActive
                              ? 'translate-x-1 bg-slate-900/[0.045] font-medium text-slate-950 dark:bg-white/[0.07] dark:text-white'
                              : 'text-slate-700 hover:translate-x-1 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                          }`}
                        >
                          {/* Subtle glowing left accent bar on hover / cross-highlight */}
                          <span
                            aria-hidden="true"
                            className={`absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-full transition-opacity duration-150 ${
                              meta.accentBarClass
                            } ${
                              isRowActive
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-90'
                            }`}
                          />

                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-transform duration-150 ${
                                meta.dotClass
                              } ${isRowActive ? 'scale-125' : 'group-hover:scale-125'}`}
                            />
                            <span className="truncate">{skill.name}</span>
                          </span>

                          <ArrowUpRight
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-all duration-150 dark:text-slate-500 ${
                              isRowActive
                                ? 'translate-x-0.5 -translate-y-0.5 text-slate-700 opacity-100 dark:text-slate-200'
                                : 'opacity-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-80'
                            }`}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
