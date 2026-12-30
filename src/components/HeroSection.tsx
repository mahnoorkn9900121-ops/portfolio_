import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  FileDown,
  Github,
  Linkedin,
  Mail,
  MapPin,
  User,
} from 'lucide-react';
import { DEVELOPER_PROFILE } from '../data/profile';
import type { ThemeMode } from '../hooks/useLocalStorage';
import type { CmsProfile } from '../types/cms';
import type { GitHubPortfolioData } from '../types/github';
import { playClickSound } from '../utils/soundEffects';
import { MagneticWrapper } from './MagneticButton';
import { NeuralNetworkCanvas } from './NeuralNetworkCanvas';
import { TypewriterRoles } from './TypewriterRoles';

interface HeroSectionProps {
  data: GitHubPortfolioData | null;
  loading: boolean;
  theme: ThemeMode;
  profile?: CmsProfile;
  cvUrl?: string;
  cvDownloadName?: string;
  onDownloadCv?: () => void;
}

const ROLE_ROTATION = [
  'Python Developer · Aspiring AI Developer',
  'Pandas · NumPy · Data Analysis & EDA',
  'AI Chatbots · Prompt Engineering · RAG',
  'React · Next.js · TypeScript & GSAP 3D',
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  data,
  theme,
  profile,
  cvUrl,
  cvDownloadName = 'Mahnoor_Rehman_CV.pdf',
  onDownloadCv,
}) => {
  const [portraitImgFailed, setPortraitImgFailed] = useState(false);
  const heroRootRef = useRef<HTMLElement>(null);

  const user = data?.user;
  const displayName =
    profile?.displayName || user?.name?.trim() || DEVELOPER_PROFILE.displayName;
  const roleLabel = profile?.roleTitle || DEVELOPER_PROFILE.roleTitle;
  const locationLabel = profile?.location || DEVELOPER_PROFILE.location;
  const availability =
    profile?.availabilityStatus || DEVELOPER_PROFILE.availabilityStatus;
  const emailAddress = profile?.email || DEVELOPER_PROFILE.email;
  const githubUrl = profile?.githubUrl || DEVELOPER_PROFILE.githubUrl;
  const linkedinUrl = profile?.linkedinUrl || DEVELOPER_PROFILE.linkedinUrl;
  const portraitImage = profile?.portraitImage?.trim() || '';
  const hasPortrait = Boolean(portraitImage) && !portraitImgFailed;
  const bioText = profile?.heroIntro || user?.bio?.trim() || DEVELOPER_PROFILE.intro;

  const nameParts = displayName.trim().split(/\s+/);
  const firstWord = nameParts[0] || 'Mahnoor';
  const remainingWords = nameParts.slice(1);

  useEffect(() => {
    setPortraitImgFailed(false);
  }, [portraitImage]);

  return (
    <section
      id="top"
      ref={heroRootRef}
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden border-b border-slate-200/90 pt-22 pb-10 dark:border-sky-500/15 sm:pt-28 sm:pb-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-80"
      />
      <div
        aria-hidden="true"
        className="animate-hero-beam pointer-events-none absolute -top-36 -left-32 h-[30rem] w-[30rem] rounded-full bg-sky-400/[0.12] blur-3xl dark:bg-[#0284C7]/20"
      />
      <div
        aria-hidden="true"
        className="animate-hero-beam pointer-events-none absolute top-10 right-0 h-[34rem] w-[34rem] rounded-full bg-teal-400/[0.10] blur-3xl dark:bg-[#0EA5E9]/18"
      />

      <NeuralNetworkCanvas theme={theme} />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-9 sm:gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Column */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div
                data-hero-stagger
                className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0369A1] dark:text-[#38BDF8]"
              >
                <span>{roleLabel}</span>
                <span aria-hidden="true" className="text-slate-500 dark:text-slate-400">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#0EA5E9]" aria-hidden="true" />
                  {locationLabel}
                </span>
              </div>

              <h1
                aria-label={`${displayName} — ${roleLabel}`}
                className="text-balance-heading mt-3 font-display text-[clamp(2.25rem,8vw,4.25rem)] font-bold leading-[1.04] tracking-tight text-[#0F172A] dark:text-white lg:leading-[1.02]"
              >
                <span className="mr-[0.26em] inline-block overflow-hidden align-bottom">
                  <span className="animate-hero-reveal inline-block">
                    {firstWord}
                  </span>
                </span>
                {remainingWords.map((word) => (
                  <span
                    key={word}
                    className="mr-[0.26em] inline-block overflow-hidden align-bottom"
                  >
                    <span
                      className="animate-hero-reveal animate-gradient-text inline-block bg-gradient-to-r from-[#0369A1] via-[#0EA5E9] to-[#14B8A6] bg-clip-text text-transparent dark:from-white dark:via-[#7DD3FC] dark:to-[#38BDF8]"
                    >
                      {word}
                    </span>
                  </span>
                ))}
              </h1>

              <div
                data-hero-stagger
                className="mt-4 font-mono text-xs font-medium text-slate-600 dark:text-[#7DD3FC] sm:text-sm"
              >
                <TypewriterRoles roles={ROLE_ROTATION} />
              </div>

              <p
                data-hero-stagger
                className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg"
              >
                {bioText}
              </p>

              <p
                data-hero-stagger
                className="mt-3 font-mono text-xs text-slate-600 dark:text-slate-400"
              >
                Availability: <span className="text-slate-900 dark:text-slate-200">{availability}</span>
              </p>

              {/* Action Buttons */}
              <div data-hero-stagger className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <MagneticWrapper className="w-full sm:w-auto">
                  <a
                    href="#projects"
                    onClick={() => playClickSound()}
                    className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-600/20 transition-all duration-150 hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:shadow-lg dark:shadow-sky-500/25 dark:hover:bg-[#0284C7] whitespace-nowrap shrink-0 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
                  >
                    <span>Explore Projects</span>
                    <ArrowDownRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                  </a>
                </MagneticWrapper>

                {cvUrl ? (
                  <MagneticWrapper strength={0.18} className="w-full sm:w-auto">
                    <a
                      href={cvUrl}
                      download={cvDownloadName}
                      onClick={() => {
                        playClickSound();
                        onDownloadCv?.();
                      }}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-2xs transition-colors duration-150 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/30 dark:bg-[#0C121E]/90 dark:text-white dark:hover:border-[#38BDF8] dark:hover:bg-[#131D2E] whitespace-nowrap shrink-0 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
                    >
                      <FileDown className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Download CV</span>
                    </a>
                  </MagneticWrapper>
                ) : onDownloadCv ? (
                  <MagneticWrapper strength={0.18} className="w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        onDownloadCv();
                      }}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] shadow-2xs transition-colors duration-150 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/30 dark:bg-[#0C121E]/90 dark:text-white dark:hover:border-[#38BDF8] dark:hover:bg-[#131D2E] whitespace-nowrap shrink-0 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
                    >
                      <FileDown className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Download CV</span>
                    </button>
                  </MagneticWrapper>
                ) : null}

                <MagneticWrapper strength={0.15} className="w-full sm:w-auto">
                  <a
                    href="#contact"
                    onClick={() => playClickSound()}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:text-[#0284C7] dark:text-slate-300 dark:hover:text-[#38BDF8] whitespace-nowrap shrink-0 sm:w-auto"
                  >
                    <span>Contact Me</span>
                  </a>
                </MagneticWrapper>
              </div>
            </div>

            <div
              data-hero-stagger
              className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200/90 pt-5 dark:border-sky-500/15"
            >
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-[#0284C7] dark:text-slate-300 dark:hover:text-[#38BDF8]"
              >
                <Github className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5" />
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-[#0284C7] dark:text-slate-300 dark:hover:text-[#38BDF8]"
              >
                <Linkedin className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5" />
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              <a
                href={`mailto:${emailAddress}`}
                className="group inline-flex min-h-[40px] max-w-full min-w-0 items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-[#0284C7] dark:text-slate-300 dark:hover:text-[#38BDF8]"
              >
                <Mail className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5" />
                <span className="break-all sm:break-normal">{emailAddress}</span>
              </a>
            </div>
          </div>

          {/* Right Column: Rounded Portrait Frame */}
          <div
            data-hero-stagger
            className="flex flex-col items-center justify-center lg:col-span-5"
          >
            <div className="relative flex flex-col items-center">
              {/* Soft ambient glow behind the rounded portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full bg-gradient-to-tr from-[#0284C7]/25 via-[#38BDF8]/15 to-[#2DD4BF]/25 blur-2xl dark:from-[#0EA5E9]/28 dark:via-[#38BDF8]/18 dark:to-[#2DD4BF]/24"
              />

              {/* Subtle outer accent ring */}
              <div className="relative rounded-full bg-gradient-to-br from-[#38BDF8]/80 via-[#0EA5E9]/35 to-[#2DD4BF]/70 p-1.5 shadow-[0_14px_40px_rgba(14,165,233,0.18)] dark:from-[#7DD3FC]/75 dark:via-[#0EA5E9]/40 dark:to-[#2DD4BF]/70 dark:shadow-[0_18px_50px_rgba(14,165,233,0.28)]">
                <div className="relative h-56 w-56 min-[390px]:h-64 min-[390px]:w-64 overflow-hidden rounded-full border-2 border-white/90 bg-gradient-to-br from-sky-50 via-white to-teal-50/70 dark:border-[#06090F] dark:from-[#0C1422] dark:via-[#06090F] dark:to-[#0C2233] sm:h-80 sm:w-80 lg:h-[360px] lg:w-[360px]">
                  {hasPortrait ? (
                    portraitImage === '/assets/portrait/mahnoor-800.webp' ||
                    portraitImage === '/assets/aistudio/Refined_Natural_Studio_Headshot_2f0fb7a3.png' ? (
                      <picture className="block h-full w-full">
                        <source
                          type="image/webp"
                          srcSet="/assets/portrait/mahnoor-480.webp?v=2 480w, /assets/portrait/mahnoor-800.webp?v=2 800w"
                          sizes="(max-width: 640px) 256px, (max-width: 1024px) 320px, 360px"
                        />
                        <img
                          src="/assets/portrait/mahnoor-800.webp?v=2"
                          alt={`${displayName} portrait`}
                          width={800}
                          height={800}
                          decoding="sync"
                          fetchPriority="high"
                          onError={() => setPortraitImgFailed(true)}
                          className="h-full w-full rounded-full object-cover object-[center_18%]"
                        />
                      </picture>
                    ) : (
                      <img
                        src={portraitImage}
                        alt={`${displayName} portrait`}
                        width={800}
                        height={800}
                        decoding="sync"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitImgFailed(true)}
                        className="h-full w-full rounded-full object-cover object-[center_18%]"
                      />
                    )
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-sky-300 bg-sky-50 text-[#0284C7] dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-[#38BDF8]">
                        <User className="h-7 w-7" />
                      </div>
                      <p className="mt-4 font-display text-sm font-semibold text-[#0F172A] dark:text-white">
                        Your Picture Here
                      </p>
                      <p className="mt-1 max-w-[170px] text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Add your photo in Admin Profile anytime
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="relative z-10 mt-5 text-center">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#0369A1] dark:text-[#7DD3FC]">
                  {hasPortrait ? roleLabel : `${locationLabel} · Ready for Photo`}
                </p>
                <p className="mt-1 font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
                  {displayName}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
