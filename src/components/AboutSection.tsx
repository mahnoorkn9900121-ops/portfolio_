import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUpRight,
  BrainCircuit,
  Code2,
  FileDown,
  Github,
  Linkedin,
  Mail,
  ShieldCheck,
  Terminal,
  User,
} from 'lucide-react';
import { DEVELOPER_PROFILE } from '../data/profile';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import type { CmsProfile } from '../types/cms';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  profile?: CmsProfile;
  avatarUrl?: string;
  projectsCount?: number;
  liveDemosCount?: number;
  cvUrl?: string;
  cvDownloadName?: string;
  onDownloadCv?: () => void;
}

const FOCUS_ICONS = [
  { id: 'ai', label: 'Artificial Intelligence', Icon: BrainCircuit },
  { id: 'security', label: 'Cybersecurity', Icon: ShieldCheck },
  { id: 'python', label: 'Python & R&D', Icon: Terminal },
  { id: 'web', label: 'Software & Web Development', Icon: Code2 },
] as const;

export const AboutSection: React.FC<AboutSectionProps> = ({
  profile,
  projectsCount = 0,
  liveDemosCount = 0,
  cvUrl,
  cvDownloadName = 'Mahnoor_Rehman_CV.pdf',
  onDownloadCv,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { reducedMotion } = useMotionCapabilities();
  const [imgFailed, setImgFailed] = useState(false);

  const displayName = profile?.displayName || DEVELOPER_PROFILE.displayName;
  const emailAddress = profile?.email || DEVELOPER_PROFILE.email;
  const githubUrl = profile?.githubUrl || DEVELOPER_PROFILE.githubUrl;
  const linkedinUrl = profile?.linkedinUrl || DEVELOPER_PROFILE.linkedinUrl;
  const handle = profile?.handle || DEVELOPER_PROFILE.handle;
  const portraitImage = profile?.portraitImage?.trim() || '/assets/portrait/mahnoor-800.webp';
  const hasPortrait = Boolean(portraitImage) && !imgFailed;

  const isLocalHeadshot =
    portraitImage === '/assets/portrait/mahnoor-800.webp' ||
    portraitImage === '/assets/aistudio/Refined_Natural_Studio_Headshot_2f0fb7a3.png';

  const hasLiveRepoCount = projectsCount > 0;
  const statValue = hasLiveRepoCount
    ? String(projectsCount).padStart(2, '0')
    : String(DEVELOPER_PROFILE.featuredRepoNames.length).padStart(2, '0');
  const statLineOne = hasLiveRepoCount ? 'PUBLIC' : 'CURATED';
  const statLineTwo = hasLiveRepoCount ? 'REPOSITORIES' : 'PROJECTS';

  useEffect(() => {
    setImgFailed(false);
  }, [portraitImage]);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-about-reveal]', {
        y: 20,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });

      gsap.from('[data-about-portrait]', {
        scale: 0.94,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-label={`About ${displayName}`}
      className="relative overflow-x-clip border-b border-[#E8E2D4] bg-[#FAF8F2] py-14 text-[#1D3C45] sm:py-20 lg:py-24"
    >
      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
        {/* Decorative curved dotted arrow (desktop editorial accent) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 270 150"
          fill="none"
          className="pointer-events-none absolute top-[210px] left-[13%] z-0 hidden w-[230px] text-[#457265] lg:block xl:left-[15%] xl:w-[260px]"
        >
          <path
            d="M 248 28 C 192 -4, 152 62, 102 104 C 66 134, 24 126, 20 82 C 19 66, 21 54, 23 44"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="6 6"
            className={reducedMotion ? '' : 'animate-about-dash'}
          />
          <path
            d="M 13 54 L 23 42 L 32 55"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Reference-matched editorial composition */}
        <div className="relative z-10 flex flex-col items-center gap-9 lg:grid lg:min-h-[560px] lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:items-start lg:gap-x-6 lg:gap-y-0">
          {/* TOP-LEFT: Personal greeting & golden name */}
          <div
            data-about-reveal
            className="w-full text-center lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:pt-2 lg:text-left"
          >
            <p className="font-[family-name:var(--font-script)] text-[clamp(2.5rem,5vw,3.35rem)] font-bold leading-[0.95] text-[#1D3C45]">
              Hy! I Am
            </p>
            <h2 className="mt-1 font-display text-[clamp(2.5rem,5.4vw,3.65rem)] font-bold leading-[1.03] tracking-tight text-[#C88A10]">
              {displayName}.
            </h2>
          </div>

          {/* TOP-RIGHT: Short authentic professional introduction */}
          <div
            data-about-reveal
            className="order-3 w-full max-w-sm text-center lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:justify-self-end lg:pt-3 lg:text-right"
          >
            <p className="text-[15px] leading-[1.65] text-[#3B5158]">
              I explore Artificial Intelligence, Cybersecurity, and Research &amp; Development—building modern, thoughtful software and web experiences.
            </p>
          </div>

          {/* CENTER: Dominant circular portrait with white matte & subtle golden ring */}
          <div
            data-about-portrait
            className="order-2 flex justify-center lg:pointer-events-none lg:order-none lg:col-span-6 lg:col-start-4 lg:row-span-3 lg:row-start-1 lg:self-end lg:pt-12"
          >
            <div className="pointer-events-auto relative h-60 w-60 min-[390px]:h-64 min-[390px]:w-64 sm:h-[320px] sm:w-[320px] lg:h-[390px] lg:w-[390px]">
              {/* Subtle golden circular rim fading softly toward the top */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[3px] rounded-full bg-gradient-to-b from-[#F4E7CC]/35 via-[#EEB545]/80 to-[#DF9A1D]"
              />
              <div className="relative h-full w-full overflow-hidden rounded-full bg-white shadow-[0_22px_50px_rgba(29,60,69,0.08)]">
                {hasPortrait ? (
                  isLocalHeadshot ? (
                    <picture className="block h-full w-full">
                      <source
                        type="image/webp"
                        srcSet="/assets/portrait/mahnoor-480.webp?v=2 480w, /assets/portrait/mahnoor-800.webp?v=2 800w"
                        sizes="(max-width: 640px) 256px, (max-width: 1024px) 320px, 390px"
                      />
                      <img
                        src="/assets/portrait/mahnoor-800.webp?v=2"
                        alt={`${displayName} portrait`}
                        width={800}
                        height={800}
                        loading="lazy"
                        decoding="async"
                        onError={() => setImgFailed(true)}
                        className="h-full w-full rounded-full object-cover object-[center_18%]"
                      />
                    </picture>
                  ) : (
                    <img
                      src={portraitImage}
                      alt={`${displayName} portrait`}
                      width={800}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="h-full w-full rounded-full object-cover object-[center_18%]"
                    />
                  )
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#F4F0E6] p-6 text-center text-[#1D3C45]">
                    <User className="h-12 w-12 text-[#2E6F68]" aria-hidden="true" />
                    <span className="mt-3 font-display text-sm font-semibold">
                      {displayName}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Floating authentic portfolio activity card */}
          <div
            data-about-reveal
            className="order-4 flex w-full justify-center lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-2 lg:items-center lg:justify-end lg:self-center lg:pt-8"
          >
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${displayName}'s GitHub profile`}
              className={`group block w-full max-w-[268px] rounded-2xl bg-white px-5 py-4 text-left shadow-[0_18px_42px_rgba(29,60,69,0.09)] transition-shadow duration-200 hover:shadow-[0_22px_50px_rgba(29,60,69,0.13)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6F68] ${
                reducedMotion ? '' : 'animate-about-float'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold tracking-tight text-[#1D3C45]">
                  Active On GitHub
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6F68] transition-colors group-hover:text-[#1D3C45]">
                  <span>@{handle.split('-')[0]}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center -space-x-2" aria-label="Core technical focus areas">
                  {FOCUS_ICONS.map(({ id, label, Icon }) => (
                    <span
                      key={id}
                      title={label}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#F3EFE4] text-[#2E6F68] shadow-[0_2px_6px_rgba(29,60,69,0.08)]"
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ))}
                </div>

                <div className="text-right">
                  {liveDemosCount > 0 ? (
                    <span className="font-display text-lg font-bold tabular-nums text-[#1D3C45]">
                      {liveDemosCount}
                      <span className="ml-1 font-sans text-[11px] font-semibold text-[#2E6F68]">
                        live
                      </span>
                    </span>
                  ) : (
                    <span className="font-display text-xs font-semibold text-[#1D3C45]">
                      AI · R&amp;D
                    </span>
                  )}
                </div>
              </div>
            </a>
          </div>

          {/* BOTTOM-LEFT: Verified portfolio stat + golden social media icons */}
          <div
            data-about-reveal
            className="order-5 flex w-full flex-col items-center gap-6 pt-2 lg:order-none lg:col-span-4 lg:col-start-1 lg:row-start-3 lg:items-start lg:gap-7 lg:self-end lg:pb-1"
          >
            <div className="flex items-center gap-3">
              <span className="font-display text-[2.45rem] font-bold leading-none tabular-nums text-[#2E6F68]">
                {statValue}
              </span>
              <div className="flex flex-col text-[11px] font-semibold uppercase leading-[1.3] tracking-[0.12em] text-[#2E464D]">
                <span>{statLineOne}</span>
                <span>{statLineTwo}</span>
              </div>
            </div>

            <nav
              aria-label="Social media and resume links"
              className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start"
            >
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub profile"
                title="GitHub"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#B87D0B] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#F3E9D2] hover:text-[#1D3C45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6F68]"
              >
                <Github className="h-[19px] w-[19px]" aria-hidden="true" />
              </a>

              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn profile"
                title="LinkedIn"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#B87D0B] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#F3E9D2] hover:text-[#1D3C45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6F68]"
              >
                <Linkedin className="h-[19px] w-[19px]" aria-hidden="true" />
              </a>

              <a
                href={`mailto:${emailAddress}`}
                aria-label="Send email"
                title="Email"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#B87D0B] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#F3E9D2] hover:text-[#1D3C45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6F68]"
              >
                <Mail className="h-[19px] w-[19px]" aria-hidden="true" />
              </a>

              {cvUrl && (
                <a
                  href={cvUrl}
                  download={cvDownloadName}
                  onClick={() => onDownloadCv?.()}
                  aria-label="Download CV"
                  title="Download CV"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#B87D0B] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#F3E9D2] hover:text-[#1D3C45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6F68]"
                >
                  <FileDown className="h-[19px] w-[19px]" aria-hidden="true" />
                </a>
              )}
            </nav>
          </div>

          {/* BOTTOM-RIGHT: Handwritten personal signature */}
          <div
            data-about-reveal
            className="order-6 flex w-full flex-col items-center lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-3 lg:items-end lg:self-end lg:pb-2 lg:text-right"
          >
            <div className="inline-flex flex-col items-center lg:items-start">
              <span className="-rotate-3 font-[family-name:var(--font-script)] text-[clamp(2.65rem,5vw,3.4rem)] font-bold leading-[0.85] text-[#1D3C45]">
                {displayName}
              </span>
              <span className="mt-1.5 font-sans text-sm font-semibold tracking-tight text-[#2E6F68] lg:pl-7">
                AI &amp; Cybersecurity Enthusiast
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
