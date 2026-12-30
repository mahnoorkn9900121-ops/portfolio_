import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronLeft, ChevronRight, ExternalLink, Github, MoveHorizontal } from 'lucide-react';
import { DEVELOPER_PROFILE } from '../data/profile';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import { buildSeamlessLoop } from '../utils/gsapSeamlessLoop';
import type { EnrichedRepo } from './ProjectsSection';

gsap.registerPlugin(ScrollTrigger, Draggable);

const CARD_SPACING = 0.1;
const MIN_LOOP_SLIDES = 10;

interface CarouselSlide {
  key: string;
  repo: EnrichedRepo;
  displayIndex: number;
}

interface InfiniteProjectCarouselProps {
  items: EnrichedRepo[];
  onSelectRepo: (repo: EnrichedRepo) => void;
  brokenImages: Record<string, boolean>;
  onImageError: (repoName: string) => void;
}

export const InfiniteProjectCarousel: React.FC<InfiniteProjectCarouselProps> = ({
  items,
  onSelectRepo,
  brokenImages,
  onImageError,
}) => {
  const { reducedMotion } = useMotionCapabilities();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const pinStageRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Seamless playhead state shared seamlessly between ScrollTrigger, Draggable, and Prev/Next buttons
  const playheadRef = useRef({ offset: 0 });
  const scrollOffsetRef = useRef(0);
  const manualOffsetRef = useRef(0);
  const targetOffsetRef = useRef(0);
  const wasDraggedRef = useRef(false);
  const scrubTweenRef = useRef<gsap.core.Tween | null>(null);
  const applyOffsetRef = useRef<(offset: number) => void>(() => {});
  const syncActiveRef = useRef<(offset: number) => void>(() => {});

  // Build an evenly cycling slide pool with >= MIN_LOOP_SLIDES DOM nodes
  // so GSAP's overlap window never animates the same DOM element twice simultaneously.
  const slides = useMemo<CarouselSlide[]>(() => {
    if (items.length === 0) return [];
    const repeatCount = Math.max(1, Math.ceil(MIN_LOOP_SLIDES / items.length));
    const list: CarouselSlide[] = [];

    for (let copy = 0; copy < repeatCount; copy++) {
      items.forEach((repo, idx) => {
        list.push({
          key: `carousel-${copy}-${repo.id}-${idx}`,
          repo,
          displayIndex: idx,
        });
      });
    }
    return list;
  }, [items]);

  const scrollToOffset = useCallback(
    (nextTarget: number, duration = 0.55, ease = 'power3.out') => {
      const snapStep = gsap.utils.snap(CARD_SPACING);
      const snapped = snapStep(nextTarget);

      targetOffsetRef.current = snapped;
      manualOffsetRef.current = snapped - scrollOffsetRef.current;

      scrubTweenRef.current?.kill();
      scrubTweenRef.current = gsap.to(playheadRef.current, {
        offset: snapped,
        duration,
        ease,
        overwrite: 'auto',
        onUpdate: () => {
          applyOffsetRef.current(playheadRef.current.offset);
        },
        onComplete: () => {
          syncActiveRef.current(playheadRef.current.offset);
        },
      });
      syncActiveRef.current(snapped);
    },
    []
  );

  const handleStep = useCallback(
    (deltaSteps: number) => {
      if (slides.length === 0) return;
      if (reducedMotion) {
        setActiveSlideIndex((prev) => (prev + deltaSteps + slides.length) % slides.length);
        return;
      }
      scrollToOffset(targetOffsetRef.current + deltaSteps * CARD_SPACING, 0.55, 'power3.out');
    },
    [reducedMotion, scrollToOffset, slides.length]
  );

  const handleCardSelect = useCallback(
    (slideIndex: number, repo: EnrichedRepo) => {
      if (wasDraggedRef.current) return;

      if (reducedMotion) {
        if (slideIndex === activeSlideIndex) {
          onSelectRepo(repo);
        } else {
          setActiveSlideIndex(slideIndex);
        }
        return;
      }

      if (slideIndex === activeSlideIndex) {
        onSelectRepo(repo);
        return;
      }

      // Compute shortest rotational distance around the seamless ring
      const count = slides.length;
      let diff = slideIndex - activeSlideIndex;
      if (diff > count / 2) diff -= count;
      if (diff < -count / 2) diff += count;
      if (diff !== 0) {
        handleStep(diff);
      }
    },
    [activeSlideIndex, handleStep, onSelectRepo, reducedMotion, slides.length]
  );

  useEffect(() => {
    if (reducedMotion || slides.length === 0 || !pinStageRef.current || !stageRef.current) {
      return;
    }

    const elements = cardRefs.current
      .slice(0, slides.length)
      .filter((el): el is HTMLDivElement => el !== null);

    if (elements.length !== slides.length) return;

    playheadRef.current.offset = 0;
    scrollOffsetRef.current = 0;
    manualOffsetRef.current = 0;
    targetOffsetRef.current = 0;
    setActiveSlideIndex(0);

    let dragReleaseTimer: number | null = null;
    const ctx = gsap.context(() => {
      const snapStep = gsap.utils.snap(CARD_SPACING);
      const wrapIndex = gsap.utils.wrap(0, elements.length);

      gsap.set(elements, {
        xPercent: 340,
        opacity: 0,
        scale: 0.38,
        rotateY: -18,
        zIndex: 1,
        force3D: true,
      });

      const animateCard = (element: HTMLDivElement) => {
        const tl = gsap.timeline();
        tl.fromTo(
          element,
          { scale: 0.38, opacity: 0, zIndex: 1 },
          {
            scale: 1,
            opacity: 1,
            zIndex: 100,
            duration: 0.5,
            yoyo: true,
            repeat: 1,
            ease: 'power1.in',
            immediateRender: false,
          }
        ).fromTo(
          element,
          { xPercent: 340, rotateY: -18 },
          {
            xPercent: -340,
            rotateY: 18,
            duration: 1,
            ease: 'none',
            immediateRender: false,
          },
          0
        );
        return tl;
      };

      const { seamlessLoop, wrapTime } = buildSeamlessLoop(elements, CARD_SPACING, animateCard);

      const applyOffset = (rawOffset: number) => {
        seamlessLoop.totalTime(wrapTime(rawOffset));
      };

      const syncActive = (rawOffset: number) => {
        const wrapped = wrapTime(rawOffset);
        const idx = wrapIndex(Math.round(wrapped / CARD_SPACING));
        setActiveSlideIndex(idx);
      };

      applyOffsetRef.current = applyOffset;
      syncActiveRef.current = syncActive;

      // Render initial centered state (index 0)
      applyOffset(0);
      syncActive(0);

      // Vertical ScrollTrigger pinning + seamless scrubbing
      const scrollSteps = Math.min(items.length, 6);
      const scrollSpan = scrollSteps * CARD_SPACING;

      ScrollTrigger.create({
        trigger: pinStageRef.current,
        start: 'top top+=76',
        end: () => `+=${Math.round(Math.max(760, window.innerHeight * 1.05))}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const nextScrollOffset = self.progress * scrollSpan;
          scrollOffsetRef.current = nextScrollOffset;
          const combined = nextScrollOffset + manualOffsetRef.current;
          targetOffsetRef.current = combined;

          scrubTweenRef.current?.kill();
          scrubTweenRef.current = gsap.to(playheadRef.current, {
            offset: combined,
            duration: 0.25,
            ease: 'power2.out',
            overwrite: 'auto',
            onUpdate: () => {
              applyOffset(playheadRef.current.offset);
              syncActive(playheadRef.current.offset);
            },
          });
        },
        onLeave: () => {
          scrollToOffset(scrollSpan + manualOffsetRef.current, 0.35, 'power2.out');
        },
        onLeaveBack: () => {
          scrollToOffset(manualOffsetRef.current, 0.35, 'power2.out');
        },
      });

      // Horizontal mouse & touch Draggable via off-DOM proxy element
      const proxy = document.createElement('div');
      let dragStartOffset = 0;

      Draggable.create(proxy, {
        type: 'x',
        trigger: stageRef.current,
        allowNativeTouchScrolling: true,
        dragClickables: false,
        minimumMovement: 6,
        onPress() {
          scrubTweenRef.current?.kill();
          dragStartOffset = playheadRef.current.offset;
          wasDraggedRef.current = false;
        },
        onDrag() {
          const deltaPx = this.x - this.startX;
          if (Math.abs(deltaPx) > 6) {
            wasDraggedRef.current = true;
          }
          const dragSensitivity = CARD_SPACING / (window.innerWidth < 640 ? 210 : 280);
          const nextOffset = dragStartOffset - deltaPx * dragSensitivity;
          playheadRef.current.offset = nextOffset;
          targetOffsetRef.current = nextOffset;
          manualOffsetRef.current = nextOffset - scrollOffsetRef.current;
          applyOffset(nextOffset);
          syncActive(nextOffset);
        },
        onRelease() {
          const snapped = snapStep(playheadRef.current.offset);
          scrollToOffset(snapped, 0.48, 'power3.out');
          if (dragReleaseTimer !== null) window.clearTimeout(dragReleaseTimer);
          dragReleaseTimer = window.setTimeout(() => {
            wasDraggedRef.current = false;
          }, 80);
        },
      });
    }, pinStageRef);

    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      if (dragReleaseTimer !== null) window.clearTimeout(dragReleaseTimer);
      window.cancelAnimationFrame(rafId);
      scrubTweenRef.current?.kill();
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [items.length, reducedMotion, scrollToOffset, slides.length]);

  const activeSlide = slides[activeSlideIndex] ?? slides[0];
  if (!activeSlide || slides.length === 0) return null;

  const formattedCurrent = String(activeSlide.displayIndex + 1).padStart(2, '0');
  const formattedTotal = String(items.length).padStart(2, '0');

  if (reducedMotion) {
    const repo = activeSlide.repo;
    const imgPath = repo.customImageUrl || DEVELOPER_PROFILE.featuredRepoImages[repo.name];
    const hasLive = Boolean(repo.homepage && repo.homepage.trim());

    return (
      <div className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Featured Highlights · Showcase
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
            {formattedCurrent} / {formattedTotal}
          </span>
        </div>

        <div className="studio-card mt-4 mx-auto max-w-md overflow-hidden rounded-2xl">
          <button
            type="button"
            onClick={() => onSelectRepo(repo)}
            className="relative h-48 w-full overflow-hidden bg-slate-100 text-left dark:bg-[#0C121E]"
          >
            {imgPath && !brokenImages[repo.name] ? (
              <img
                src={imgPath}
                alt={`Visual preview for ${repo.name}`}
                width={760}
                height={568}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => onImageError(repo.name)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col justify-end bg-gradient-to-br from-sky-50 via-white to-teal-50 p-5 dark:from-[#0C1422] dark:to-[#0C2233]">
                <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                  {repo.language || 'Repository'}
                </span>
                <span className="mt-1 font-display text-xl font-bold text-[#0F172A] dark:text-white">
                  {repo.name}
                </span>
              </div>
            )}
          </button>

          <div className="p-5">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-mono tabular-nums">{formattedCurrent}</span>
              <span aria-hidden="true">·</span>
              <span>{repo.language || 'Web'}</span>
              {hasLive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#0369A1] dark:text-[#38BDF8]">Live Demo</span>
                </>
              )}
            </div>
            <h4 className="mt-2 font-display text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              {repo.name}
            </h4>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {repo.description?.trim() ||
                'Full-stack repository with source code and project architecture available on GitHub.'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Previous featured project"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next featured project"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap shrink-0"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={pinStageRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured projects infinite 3D carousel"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleStep(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleStep(1);
        }
      }}
      className="relative mt-10 overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-sky-50/70 px-4 py-5 outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] dark:border-sky-500/20 dark:from-[#080D17] dark:via-[#080D17] dark:to-[#0C1A2B] sm:px-6 sm:py-6"
    >
      {/* Ambient Center Sky-Azure Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/12 blur-3xl dark:bg-[#0EA5E9]/16"
      />

      {/* Showcase Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Featured Highlights · 3D Showcase
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <MoveHorizontal className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Drag horizontally, scroll, or use controls to explore infinitely</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            aria-live="polite"
            className="font-mono text-xs font-medium tabular-nums text-[#0369A1] dark:text-[#38BDF8]"
          >
            {formattedCurrent} / {formattedTotal}
          </span>
        </div>
      </div>

      {/* Infinite 3D Stage */}
      <div
        ref={stageRef}
        className="relative z-10 mt-3 h-[416px] w-full cursor-grab overflow-hidden select-none touch-pan-y active:cursor-grabbing sm:h-[452px] lg:h-[480px]"
      >
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center [perspective:1200px]">
          {slides.map((slide, idx) => {
            const { repo, displayIndex } = slide;
            const imgPath =
              repo.customImageUrl || DEVELOPER_PROFILE.featuredRepoImages[repo.name];
            const hasLive = Boolean(repo.homepage && repo.homepage.trim());
            const isCenter = idx === activeSlideIndex;
            const slideNum = String(displayIndex + 1).padStart(2, '0');

            return (
              <div
                key={slide.key}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                aria-hidden={!isCenter}
                className="pointer-events-auto absolute w-[264px] will-change-transform sm:w-[316px] lg:w-[356px]"
              >
                <article
                  onClick={() => handleCardSelect(idx, repo)}
                  className={`studio-card group flex h-[388px] flex-col overflow-hidden rounded-2xl transition-colors duration-300 sm:h-[420px] lg:h-[448px] ${
                    isCenter
                      ? 'cursor-pointer border-[#0EA5E9]/60 shadow-xl shadow-sky-500/15 dark:border-[#38BDF8]/65 dark:shadow-[0_20px_54px_rgba(14,165,233,0.22)]'
                      : 'cursor-pointer hover:border-[#0EA5E9]/35'
                  }`}
                >
                  {/* Visual Preview */}
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100 dark:bg-[#0C121E]">
                    {imgPath && !brokenImages[repo.name] ? (
                      <img
                        src={imgPath}
                        alt={`Visual preview for ${repo.name}`}
                        width={760}
                        height={568}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onError={() => onImageError(repo.name)}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-sky-50 via-white to-teal-50 p-5 dark:from-[#0C1422] dark:via-[#0F172A] dark:to-[#0C2233]">
                        <span className="font-mono text-2xl font-bold tabular-nums text-[#0284C7]/30 dark:text-[#38BDF8]/40">
                          {slideNum}
                        </span>
                        <div>
                          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            {repo.language || 'Web Application'}
                          </span>
                          <p className="mt-1 truncate font-display text-xl font-bold text-[#0F172A] dark:text-white">
                            {repo.name}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-mono font-semibold tabular-nums text-[#0369A1] dark:text-[#38BDF8]">
                          {slideNum}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{repo.language || 'Web'}</span>
                        {hasLive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#0369A1] dark:text-[#7DD3FC] whitespace-nowrap">
                              Live Demo
                            </span>
                          </>
                        )}
                      </div>

                      <h4 className="mt-2 truncate font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-xl">
                        {repo.name}
                      </h4>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                        {repo.description?.trim() ||
                          'Full-stack repository with source code and project architecture available on GitHub.'}
                      </p>
                    </div>

                    <div
                      className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3.5 dark:border-sky-500/15"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <a
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isCenter ? 0 : -1}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:border-sky-500/35 dark:hover:bg-[#132036] whitespace-nowrap"
                      >
                        <Github className="h-3.5 w-3.5" />
                        <span>Code</span>
                      </a>

                      {hasLive && (
                        <a
                          href={repo.homepage!}
                          target="_blank"
                          rel="noopener noreferrer"
                          tabIndex={isCenter ? 0 : -1}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:hover:bg-[#0284C7] whitespace-nowrap"
                        >
                          <span>Live Demo</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        tabIndex={isCenter ? 0 : -1}
                        onClick={() => onSelectRepo(repo)}
                        className="ml-auto inline-flex min-h-[36px] items-center px-2 py-1.5 text-xs font-semibold text-[#0369A1] transition-colors hover:text-[#0EA5E9] dark:text-[#7DD3FC] dark:hover:text-[#38BDF8] whitespace-nowrap"
                      >
                        View Project
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          aria-label="Previous project"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Previous</span>
        </button>

        {/* Quick-jump dots matching unique project count */}
        <div className="hidden items-center gap-1.5 px-2 sm:flex" aria-label="Carousel project indicators">
          {items.map((item, idx) => {
            const isCurrent = activeSlide.displayIndex === idx;
            return (
              <button
                key={`dot-${item.id}`}
                type="button"
                aria-label={`Show ${item.name}`}
                aria-current={isCurrent ? 'true' : undefined}
                onClick={() => {
                  if (isCurrent) return;
                  const count = slides.length;
                  let bestDiff = 0;
                  let bestAbs = Infinity;
                  slides.forEach((s, sIdx) => {
                    if (s.displayIndex !== idx) return;
                    let d = sIdx - activeSlideIndex;
                    if (d > count / 2) d -= count;
                    if (d < -count / 2) d += count;
                    if (Math.abs(d) < bestAbs) {
                      bestAbs = Math.abs(d);
                      bestDiff = d;
                    }
                  });
                  if (bestDiff !== 0) {
                    handleStep(bestDiff);
                  }
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-6 bg-[#0284C7] dark:bg-[#38BDF8]'
                    : 'w-2 bg-slate-300 hover:bg-[#0EA5E9] dark:bg-sky-950/80 dark:hover:bg-[#38BDF8]'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleStep(1)}
          aria-label="Next project"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#0284C7] bg-[#0284C7] px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:border-[#0369A1] hover:bg-[#0369A1] dark:border-[#0EA5E9] dark:bg-[#0EA5E9] dark:text-white dark:hover:border-[#0284C7] dark:hover:bg-[#0284C7] whitespace-nowrap shrink-0"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
