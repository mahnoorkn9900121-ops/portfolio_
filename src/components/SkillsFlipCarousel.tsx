import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ArrowLeft, ArrowRight, Box, Sparkles } from 'lucide-react';
import { renderSkillIcon, resolveDefaultSkillIcon } from '../utils/skillIcons';
import { playClickSound } from '../utils/soundEffects';

gsap.registerPlugin(Flip);

export interface CarouselSkillEntry {
  uid: string;
  name: string;
  detail: string;
  bullets?: string[];
  level: number;
  showProficiency: boolean;
  icon: string;
  categoryId: string;
  categoryTitle: string;
  shortCategory: string;
  indexInCategory: number;
  isAiCategory: boolean;
}

interface SkillsFlipCarouselProps {
  skills: CarouselSkillEntry[];
  filterKey: string;
  reducedMotion: boolean;
  interactiveMotion: boolean;
  onInspectIn3D?: (skill: CarouselSkillEntry) => void;
}

type SlotRole = 'far-left' | 'mid-left' | 'center' | 'mid-right' | 'far-right';

interface WindowSlot {
  skill: CarouselSkillEntry;
  offset: number;
  role: SlotRole;
  skillIndex: number;
}

function getSlotRole(offset: number): SlotRole {
  if (offset <= -2) return 'far-left';
  if (offset === -1) return 'mid-left';
  if (offset === 0) return 'center';
  if (offset === 1) return 'mid-right';
  return 'far-right';
}

function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export const SkillsFlipCarousel: React.FC<SkillsFlipCarouselProps> = ({
  skills,
  filterKey,
  reducedMotion,
  interactiveMotion,
  onInspectIn3D,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const directionRef = useRef<1 | -1>(1);
  const activeFlipTlRef = useRef<gsap.core.Timeline | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const prevFilterKeyRef = useRef(filterKey);

  // Reset cleanly when category filter changes
  useEffect(() => {
    if (prevFilterKeyRef.current !== filterKey) {
      prevFilterKeyRef.current = filterKey;
      flipStateRef.current = null;
      activeFlipTlRef.current?.kill();
      activeFlipTlRef.current = null;
      setActiveIndex(0);
    }
  }, [filterKey]);

  // Clamp index if skill list shrinks dynamically
  useEffect(() => {
    if (skills.length > 0 && activeIndex >= skills.length) {
      flipStateRef.current = null;
      setActiveIndex(0);
    }
  }, [skills.length, activeIndex]);

  // Compute deterministic visible window slots centered on activeIndex
  const windowSlots = useMemo<WindowSlot[]>(() => {
    const total = skills.length;
    if (total === 0) return [];

    let offsets: number[];
    if (total >= 5) {
      offsets = [-2, -1, 0, 1, 2];
    } else if (total === 4) {
      offsets = [-1, 0, 1, 2];
    } else if (total === 3) {
      offsets = [-1, 0, 1];
    } else if (total === 2) {
      offsets = [0, 1];
    } else {
      offsets = [0];
    }

    return offsets.map((offset) => {
      const idx = wrapIndex(activeIndex + offset, total);
      return {
        skill: skills[idx],
        offset,
        role: getSlotRole(offset),
        skillIndex: idx,
      };
    });
  }, [skills, activeIndex]);

  const captureFlipState = useCallback(() => {
    if (reducedMotion || !stageRef.current) {
      flipStateRef.current = null;
      return;
    }

    if (activeFlipTlRef.current) {
      activeFlipTlRef.current.kill();
      activeFlipTlRef.current = null;
    }

    const targets = stageRef.current.querySelectorAll<HTMLElement>('[data-flip-card]');
    if (targets.length === 0) {
      flipStateRef.current = null;
      return;
    }

    Flip.killFlipsOf(targets, true);
    flipStateRef.current = Flip.getState(targets, {
      props: 'opacity',
      simple: false,
    });
  }, [reducedMotion]);

  const stepCarousel = useCallback(
    (delta: number) => {
      if (skills.length <= 1) return;
      playClickSound();
      directionRef.current = delta >= 0 ? 1 : -1;
      captureFlipState();
      setActiveIndex((prev) => wrapIndex(prev + delta, skills.length));
    },
    [skills.length, captureFlipState]
  );

  const jumpToOffset = useCallback(
    (offset: number) => {
      if (offset === 0 || skills.length <= 1) return;
      stepCarousel(offset);
    },
    [skills.length, stepCarousel]
  );

  const categoryAnchors = useMemo(() => {
    const seen = new Set<string>();
    const anchors: Array<{ id: string; label: string; firstIndex: number }> = [];
    skills.forEach((s, idx) => {
      if (!seen.has(s.categoryId)) {
        seen.add(s.categoryId);
        anchors.push({
          id: s.categoryId,
          label: s.shortCategory,
          firstIndex: idx,
        });
      }
    });
    return anchors;
  }, [skills]);

  const jumpToIndex = useCallback(
    (targetIdx: number) => {
      if (skills.length <= 1) return;
      const wrapped = wrapIndex(targetIdx, skills.length);
      if (wrapped === activeIndex) return;
      playClickSound();
      directionRef.current = wrapped > activeIndex ? 1 : -1;
      captureFlipState();
      setActiveIndex(wrapped);
    },
    [activeIndex, skills.length, captureFlipState]
  );

  // Execute real GSAP Flip transition after React commits reordered/resized slots
  useLayoutEffect(() => {
    const captured = flipStateRef.current;
    flipStateRef.current = null;

    if (!captured || reducedMotion || !stageRef.current) return;

    const targets = stageRef.current.querySelectorAll<HTMLElement>('[data-flip-card]');
    if (targets.length === 0) return;

    const dir = directionRef.current;

    const tl = Flip.from(captured, {
      targets,
      duration: 0.62,
      ease: 'power3.inOut',
      scale: true,
      nested: true,
      prune: true,
      onEnter: (elements) =>
        gsap.from(elements, {
          opacity: 0,
          scale: 0.72,
          x: dir > 0 ? 58 : -58,
          duration: 0.54,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }),
      onComplete: () => {
        if (activeFlipTlRef.current === tl) {
          activeFlipTlRef.current = null;
        }
      },
    });

    activeFlipTlRef.current = tl;
  }, [activeIndex, reducedMotion]);

  // Cleanup any running timeline on unmount
  useEffect(() => {
    return () => {
      activeFlipTlRef.current?.kill();
    };
  }, []);

  const handleCardTiltMove = (
    e: React.MouseEvent<HTMLDivElement>,
    isCenterProminent: boolean
  ) => {
    if (!interactiveMotion || !isCenterProminent) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const xNorm = px / rect.width - 0.5;
    const yNorm = py / rect.height - 0.5;

    el.style.transform = `perspective(960px) rotateX(${(-yNorm * 6).toFixed(
      2
    )}deg) rotateY(${(xNorm * 6).toFixed(2)}deg) translateY(-4px)`;

    const glow = el.querySelector<HTMLElement>('[data-carousel-glow]');
    if (glow) {
      glow.style.background = `radial-gradient(230px circle at ${px}px ${py}px, rgba(14, 165, 233, 0.18), transparent 72%)`;
      glow.style.opacity = '1';
    }
  };

  const handleCardTiltLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.style.transform =
      'perspective(960px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    const glow = el.querySelector<HTMLElement>('[data-carousel-glow]');
    if (glow) {
      glow.style.opacity = '0';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCarousel(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCarousel(-1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 42) {
      stepCarousel(diff > 0 ? 1 : -1);
    }
  };

  if (skills.length === 0) return null;

  const activeSkill = skills[wrapIndex(activeIndex, skills.length)];

  return (
    <div
      className="mt-8"
      aria-label="Interactive skills showcase carousel"
      onKeyDown={handleKeyDown}
    >
      {/* Dashed Carousel Stage inspired by GSAP FLIP Carousel layout, styled to Sky-Azure light/dark theme */}
      <div
        ref={stageRef}
        tabIndex={0}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden rounded-2xl border border-dashed border-sky-400/55 bg-white/60 px-3 py-6 shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] dark:border-sky-400/35 dark:bg-[#080E18]/75 sm:px-5 sm:py-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-1/2 h-40 -translate-y-1/2 rounded-full bg-gradient-to-r from-sky-400/12 via-teal-400/15 to-sky-400/12 blur-3xl dark:from-[#0EA5E9]/14 dark:via-[#2DD4BF]/14 dark:to-[#0EA5E9]/14"
        />

        {/* 5-Slot Horizontal FLIP Stage */}
        <div className="relative z-10 flex min-h-[290px] items-center justify-center gap-2.5 sm:min-h-[330px] sm:gap-3.5 lg:gap-4">
          {windowSlots.map((slot) => {
            const { skill, offset, role } = slot;
            const iconKey =
              skill.icon || resolveDefaultSkillIcon(skill.name, skill.categoryId);
            const isCenter = role === 'center';
            const isMid = role === 'mid-left' || role === 'mid-right';
            const isFar = role === 'far-left' || role === 'far-right';
            const showBar = Boolean(skill.showProficiency && skill.level > 0);
            const pct = Math.max(10, Math.min(100, skill.level));

            // Responsive sizing per slot role so center cards are prominent and side cards peek softly
            const slotFrameClasses = isCenter
              ? 'z-30 w-[86%] max-w-[290px] sm:w-[33%] sm:max-w-[270px] md:w-[27%] md:max-w-[260px] h-[278px] sm:h-[312px] opacity-100'
              : isMid
              ? 'z-20 hidden sm:flex sm:w-[29%] sm:max-w-[245px] md:w-[24%] md:max-w-[238px] h-[268px] sm:h-[292px] opacity-95'
              : 'z-10 hidden md:flex md:w-[11%] md:max-w-[128px] h-[196px] opacity-50 hover:opacity-80';

            return (
              <div
                key={skill.uid}
                data-flip-card
                data-flip-id={skill.uid}
                onClick={() => {
                  if (!isCenter) jumpToOffset(offset);
                }}
                role={isCenter ? undefined : 'button'}
                tabIndex={isCenter ? undefined : 0}
                aria-label={
                  isCenter
                    ? undefined
                    : `Focus ${skill.name} in skills carousel`
                }
                onKeyDown={(e) => {
                  if (!isCenter && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    jumpToOffset(offset);
                  }
                }}
                className={`group relative shrink-0 rounded-2xl p-[1.5px] transition-opacity duration-300 ${
                  isCenter ? '' : 'cursor-pointer'
                } ${slotFrameClasses}`}
              >
                {/* Animated glowing gradient border matching portfolio Sky-Azure / Teal accents */}
                <div
                  aria-hidden="true"
                  className={`skill-gradient-border pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300 ${
                    isCenter
                      ? 'opacity-100 shadow-lg shadow-sky-500/20 dark:shadow-[#0EA5E9]/25'
                      : isMid
                      ? 'opacity-55 group-hover:opacity-100'
                      : 'opacity-30 group-hover:opacity-75'
                  }`}
                />

                {/* Card Surface with 3D Hover Tilt & Mouse Glow */}
                <div
                  onMouseMove={(e) => handleCardTiltMove(e, isCenter || isMid)}
                  onMouseLeave={handleCardTiltLeave}
                  className={`studio-card relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[14.5px] transition-transform duration-200 ease-out hover:will-change-transform ${
                    isFar ? 'p-3 text-center' : 'p-4 sm:p-5'
                  }`}
                >
                  {interactiveMotion && (isCenter || isMid) && (
                    <div
                      data-carousel-glow
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
                    />
                  )}

                  {/* Top Micro-Label & Icon */}
                  <div className="relative z-10">
                    {!isFar ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
                          {String(skill.indexInCategory + 1).padStart(2, '0')} ·{' '}
                          {skill.shortCategory}
                        </span>
                        {skill.isAiCategory && (
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0EA5E9] dark:text-[#2DD4BF]" />
                        )}
                      </div>
                    ) : (
                      <span className="block truncate font-mono text-[9px] font-semibold uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
                        {skill.shortCategory}
                      </span>
                    )}
                  </div>

                  {/* Center Showcase: Floating Technology Icon + Title + Concise Detail */}
                  <div
                    className={`relative z-10 flex flex-col items-center text-center ${
                      isFar ? 'my-auto gap-2' : 'my-auto gap-3'
                    }`}
                  >
                    <div
                      style={reducedMotion ? undefined : { animationDelay: `${(slot.skillIndex % 3) * 350}ms` }}
                      className={`flex items-center justify-center rounded-2xl border border-slate-200/90 bg-white transition-all duration-200 dark:border-sky-500/25 dark:bg-[#0D1626] ${
                        reducedMotion ? '' : 'animate-studio-float'
                      } ${
                        isFar
                          ? 'h-10 w-10 text-[#0284C7] dark:text-[#7DD3FC]'
                          : isCenter
                          ? 'h-16 w-16 shadow-md shadow-sky-500/15 ring-2 ring-sky-400/35 dark:shadow-[#0EA5E9]/20 dark:ring-[#38BDF8]/35'
                          : 'h-13 w-13 text-[#0284C7] group-hover:border-sky-300/80 dark:text-[#38BDF8] dark:group-hover:border-sky-400/50'
                      }`}
                    >
                      {renderSkillIcon(
                        iconKey,
                        isFar ? 'h-5 w-5' : isCenter ? 'h-8 w-8' : 'h-6 w-6'
                      )}
                    </div>

                    <div className="w-full">
                      <h3
                        className={`font-display font-bold tracking-tight text-[#0F172A] dark:text-white ${
                          isFar
                            ? 'line-clamp-2 text-xs'
                            : isCenter
                            ? 'text-lg sm:text-xl'
                            : 'text-base sm:text-lg'
                        }`}
                      >
                        {skill.name}
                      </h3>

                      {!isFar && (
                        isCenter && skill.bullets && skill.bullets.length > 0 ? (
                          <ul className="mt-2.5 space-y-1.5 text-left text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                            {skill.bullets.slice(0, 3).map((pt, ptIdx) => (
                              <li key={`${skill.uid}-cb-${ptIdx}`} className="flex items-start gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-br from-[#0284C7] to-[#14B8A6] dark:from-[#38BDF8] dark:to-[#2DD4BF]"
                                />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {skill.detail}
                          </p>
                        )
                      )}
                    </div>
                  </div>

                  {/* Bottom Footer / Optional Proficiency or 3D Orbit Inspect */}
                  <div className="relative z-10">
                    {isFar ? (
                      <span className="block font-mono text-[9px] text-slate-600 dark:text-slate-400">
                        Click to center
                      </span>
                    ) : showBar ? (
                      <div className="space-y-1 border-t border-slate-200/80 pt-2.5 dark:border-sky-500/15">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-medium text-slate-600 dark:text-slate-400">
                            Proficiency
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#131F30]">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2DD4BF]"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px] dark:border-sky-500/15">
                        <span className="font-mono text-slate-600 dark:text-slate-400">
                          {isCenter ? 'Focused Stack' : 'Core Skill'}
                        </span>
                        {onInspectIn3D ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playClickSound();
                              onInspectIn3D(skill);
                            }}
                            className="inline-flex items-center gap-1 font-mono font-semibold text-[#0369A1] transition-colors hover:text-[#0EA5E9] dark:text-[#7DD3FC] dark:hover:text-[#38BDF8]"
                          >
                            <Box className="h-3 w-3" />
                            <span>3D Orbit →</span>
                          </button>
                        ) : (
                          <span className="font-mono text-slate-600 dark:text-slate-400">
                            {skill.shortCategory}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Indicator Bar, Prev/Next Controls & Quick Category Jump */}
      <div className="mt-5 flex flex-col items-center gap-4">
        {/* Smooth Progress Indicator across all skills */}
        <div
          aria-hidden="true"
          className="h-1 w-full max-w-md overflow-hidden rounded-full bg-slate-200/90 dark:bg-sky-500/15"
        >
          <div
            style={{
              width: `${((wrapIndex(activeIndex, skills.length) + 1) / Math.max(1, skills.length)) * 100}%`,
            }}
            className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#14B8A6] transition-[width] duration-300 ease-out dark:from-[#38BDF8] dark:to-[#2DD4BF]"
          />
        </div>

        <div className="flex w-full max-w-xl flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => stepCarousel(-1)}
            disabled={skills.length <= 1}
            aria-label="Previous skill"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-[#0F172A] shadow-2xs transition-all hover:border-[#0EA5E9] hover:text-[#0284C7] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:border-sky-500/35 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <span className="max-w-full truncate px-1 text-center font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
            {String(wrapIndex(activeIndex, skills.length) + 1).padStart(2, '0')} /{' '}
            {String(skills.length).padStart(2, '0')} · {activeSkill.name}
          </span>

          <button
            type="button"
            onClick={() => stepCarousel(1)}
            disabled={skills.length <= 1}
            aria-label="Next skill"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-[#0F172A] shadow-2xs transition-all hover:border-[#0EA5E9] hover:text-[#0284C7] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:border-sky-500/35 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            <span>Next</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Category Jump Controls */}
        {categoryAnchors.length > 1 && (
          <div
            role="group"
            aria-label="Jump to skill category in carousel"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            {categoryAnchors.map((anchor) => {
              const isCurrent = activeSkill.categoryId === anchor.id;
              return (
                <button
                  key={anchor.id}
                  type="button"
                  onClick={() => jumpToIndex(anchor.firstIndex)}
                  aria-pressed={isCurrent}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-[#0284C7]/12 text-[#0369A1] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]'
                      : 'text-slate-600 hover:bg-slate-200/60 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  {anchor.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SkillsFlipCarousel;
