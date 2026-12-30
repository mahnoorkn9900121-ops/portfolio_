import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EDUCATION_TIMELINE } from '../data/profile';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import type { CmsExperienceEntry } from '../types/cms';

gsap.registerPlugin(ScrollTrigger);

interface ExperienceSectionProps {
  experience?: CmsExperienceEntry[];
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({ experience }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { reducedMotion } = useMotionCapabilities();
  const entries = experience && experience.length > 0 ? experience : EDUCATION_TIMELINE;

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-timeline-progress]', {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-timeline-track]',
          start: 'top 75%',
          end: 'bottom 65%',
          scrub: true,
        },
      });

      const isCompact = window.innerWidth < 768;
      const cards = gsap.utils.toArray<HTMLElement>('[data-timeline-item]');
      cards.forEach((card) => {
        const side = card.dataset.timelineSide;
        const fromX = isCompact ? 0 : side === 'left' ? -36 : 36;

        gsap.from(card, {
          x: fromX,
          y: 22,
          opacity: 0,
          scale: 0.97,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 84%',
            once: true,
          },
        });
      });

      const connectors = gsap.utils.toArray<HTMLElement>('[data-timeline-connector]');
      connectors.forEach((connector) => {
        gsap.from(connector, {
          scaleX: 0,
          duration: 0.45,
          ease: 'power2.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: connector,
            start: 'top 84%',
            once: true,
          },
        });
      });

      const nodes = gsap.utils.toArray<HTMLElement>('[data-timeline-node]');
      nodes.forEach((node) => {
        gsap.from(node, {
          scale: 0,
          opacity: 0,
          duration: 0.4,
          ease: 'back.out(2)',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: node,
            start: 'top 84%',
            once: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion, entries.length]);

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="studio-band-alt relative overflow-hidden border-b border-slate-200/90 py-16 dark:border-sky-500/15 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -left-24 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl dark:bg-[#0EA5E9]/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-16 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl dark:bg-[#2DD4BF]/10"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0369A1] dark:text-[#38BDF8]">
            06. Journey &amp; Foundations
          </p>
          <h2 className="text-balance-heading mt-2 font-display text-[clamp(1.875rem,5vw,3rem)] font-bold leading-tight tracking-tight text-[#0F172A] dark:text-white">
            Experience &amp; Milestones
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Continuous progression across full-stack TypeScript development, UI architecture, Python data workflows, and live cloud shipping.
          </p>
        </div>

        <div data-timeline-track className="relative mt-12 pl-7 md:mt-16 md:pl-0">
          {/* Static Background Rail (left on mobile, centered on md+) */}
          <div
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-2.5 w-px bg-slate-200 dark:bg-sky-500/20 md:left-1/2 md:-translate-x-1/2"
          />

          {/* Animated Scroll-Scrubbed Sky-Azure -> Mint-Teal Progress Rail */}
          <div
            data-timeline-progress
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-2.5 w-[2px] origin-top bg-gradient-to-b from-[#0369A1] via-[#0EA5E9] to-[#2DD4BF] shadow-[0_0_12px_rgba(14,165,233,0.45)] md:left-1/2 md:-translate-x-1/2"
          />

          <div className="space-y-8 md:space-y-10">
            {entries.map((entry, idx) => {
              // Index 0 (Applied AI Interfaces & RAG Grounding) -> right
              // Index 1 (Python Data Analysis & Jupyter Workflows) -> left
              // Subsequent entries alternate right / left cleanly
              const isLeft = idx % 2 === 1;
              const side = isLeft ? 'left' : 'right';

              return (
                <div
                  key={entry.id}
                  className="relative grid grid-cols-1 items-center md:grid-cols-2 md:gap-12"
                >
                  {/* Central Glowing Milestone Node */}
                  <div
                    data-timeline-node
                    aria-hidden="true"
                    className="absolute top-8 -left-[25px] z-20 flex h-4 w-4 items-center justify-center md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2"
                  >
                    {!reducedMotion && (
                      <span
                        style={{ animationDelay: `${idx * 450}ms` }}
                        className="animate-studio-pulse-ring absolute inset-0 rounded-full bg-[#0EA5E9]/45 dark:bg-[#38BDF8]/50"
                      />
                    )}
                    <span className="relative h-3.5 w-3.5 rounded-full border-2 border-[#0284C7] bg-white shadow-xs dark:border-[#38BDF8] dark:bg-[#06090F] dark:shadow-[0_0_14px_rgba(14,165,233,0.75)]" />
                  </div>

                  {/* Animated Horizontal Connector Branch (desktop) */}
                  <div
                    data-timeline-connector
                    aria-hidden="true"
                    className={`hidden md:block absolute top-1/2 z-10 h-px w-6 -translate-y-1/2 bg-gradient-to-r ${
                      isLeft
                        ? 'right-1/2 origin-right from-[#0EA5E9]/25 to-[#0EA5E9]/80'
                        : 'left-1/2 origin-left from-[#0EA5E9]/80 to-[#2DD4BF]/35'
                    }`}
                  />

                  {/* Alternating Card Container */}
                  <div
                    className={
                      isLeft
                        ? 'md:col-start-1 md:pr-2'
                        : 'md:col-start-2 md:pl-2'
                    }
                  >
                    <article
                      data-timeline-item
                      data-timeline-side={side}
                      className={`group relative rounded-2xl p-[1px] ${
                        reducedMotion ? '' : 'transition-transform duration-200 ease-out hover:-translate-y-1'
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="skill-gradient-border pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />

                      <div className="studio-card relative overflow-hidden rounded-[15px] p-6 transition-colors duration-200 group-hover:border-[#0EA5E9]/50 sm:p-7">
                        {/* Subtle top-corner ambient shimmer */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute -top-14 h-32 w-32 rounded-full bg-sky-400/10 blur-2xl transition-opacity duration-300 group-hover:opacity-100 dark:bg-[#0EA5E9]/14 ${
                            isLeft ? '-left-10' : '-right-10'
                          }`}
                        />

                        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-2">
                            {!reducedMotion && idx === 0 && (
                              <span
                                aria-hidden="true"
                                className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#0EA5E9] shadow-[0_0_8px_rgba(14,165,233,0.8)]"
                              />
                            )}
                            <p className="font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">
                              {entry.period}
                            </p>
                          </div>

                          <span className="rounded-md border border-sky-500/20 bg-sky-50/80 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0369A1] dark:border-sky-400/25 dark:bg-[#0E2238]/80 dark:text-[#7DD3FC]">
                            {entry.category}
                          </span>
                        </div>

                        <h3 className="relative z-10 mt-3 font-display text-xl font-bold tracking-tight text-[#0F172A] transition-colors group-hover:text-[#0284C7] dark:text-white dark:group-hover:text-[#38BDF8]">
                          {entry.title}
                        </h3>

                        <p className="relative z-10 mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
                          {entry.organization}
                        </p>

                        <p className="relative z-10 mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                          {entry.description}
                        </p>

                        <ul className="relative z-10 mt-4 space-y-2 border-t border-slate-200/80 pt-3.5 text-sm text-slate-600 dark:border-sky-500/15 dark:text-slate-400">
                          {entry.highlights.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 transition-transform duration-200 group-hover:translate-x-0.5"
                            >
                              <span
                                aria-hidden="true"
                                className="mt-0.5 font-bold text-[#0284C7] dark:text-[#38BDF8]"
                              >
                                ·
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
