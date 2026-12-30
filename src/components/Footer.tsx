import React from 'react';
import { ArrowUp, Github, Linkedin, Lock, Mail, Moon, Sun } from 'lucide-react';
import { DEVELOPER_PROFILE } from '../data/profile';
import type { ThemeMode } from '../hooks/useLocalStorage';
import type { CmsProfile } from '../types/cms';
import { MagneticWrapper } from './MagneticButton';

interface FooterProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile?: CmsProfile;
  onOpenAdmin?: () => void;
  onResetConsent?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  theme,
  onToggleTheme,
  profile,
  onOpenAdmin,
  onResetConsent,
}) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName = profile?.displayName || DEVELOPER_PROFILE.displayName;
  const githubUrl = profile?.githubUrl || DEVELOPER_PROFILE.githubUrl;
  const linkedinUrl = profile?.linkedinUrl || DEVELOPER_PROFILE.linkedinUrl;
  const emailAddress = profile?.email || DEVELOPER_PROFILE.email;

  return (
    <footer className="relative overflow-hidden border-t border-slate-200/90 bg-white py-12 dark:border-sky-500/20 dark:bg-[#06090F]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
        <div className="flex items-center gap-4">
          {/* Sky-Azure & Mint-Teal Dual Orbital Emblem */}
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 48 48" className="h-11 w-11 animate-studio-orbit">
              <ellipse
                cx="24"
                cy="24"
                rx="20"
                ry="8.5"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="1.75"
                strokeOpacity="0.85"
                transform="rotate(-24 24 24)"
              />
            </svg>
            <svg viewBox="0 0 48 48" className="absolute inset-0 h-11 w-11 animate-studio-orbit-reverse">
              <ellipse
                cx="24"
                cy="24"
                rx="20"
                ry="8.5"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="1.35"
                strokeOpacity="0.8"
                transform="rotate(28 24 24)"
              />
            </svg>
            <span className="h-2 w-2 rounded-full bg-[#0EA5E9] shadow-[0_0_12px_rgba(14,165,233,0.75)]" />
          </div>

          <div>
            <p className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              {displayName}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              © {new Date().getFullYear()} {displayName} · {profile?.roleTitle || DEVELOPER_PROFILE.roleTitle} · {profile?.location || DEVELOPER_PROFILE.location}
            </p>
          </div>
        </div>

        <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <a href="#top" className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]">
            Home
          </a>
          <a href="#about" className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]">
            About
          </a>
          <a href="#skills" className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]">
            Skills
          </a>
          <a href="#projects" className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]">
            Projects
          </a>
          <a href="#certificates" className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]">
            Certificates
          </a>
          <a href="#contact" className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]">
            Contact
          </a>
          {onResetConsent && (
            <button
              type="button"
              onClick={onResetConsent}
              className="transition-colors hover:text-[#0284C7] dark:hover:text-[#38BDF8]"
            >
              Privacy
            </button>
          )}
          {onOpenAdmin && (
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onOpenAdmin();
              }}
              className="inline-flex items-center gap-1 text-slate-600 transition-colors hover:text-[#0284C7] dark:text-slate-400 dark:hover:text-[#38BDF8]"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Admin</span>
            </a>
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/20 dark:bg-[#0C121E] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            <Github className="h-4 w-4" />
          </a>

          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/20 dark:bg-[#0C121E] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            <Linkedin className="h-4 w-4" />
          </a>

          <a
            href={`mailto:${emailAddress}`}
            aria-label="Send email"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/20 dark:bg-[#0C121E] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            <Mail className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/20 dark:bg-[#0C121E] dark:text-slate-300 dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-[#7DD3FC]" /> : <Moon className="h-4 w-4" />}
          </button>

          <MagneticWrapper strength={0.2}>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Top</span>
            </button>
          </MagneticWrapper>
        </div>
      </div>
    </footer>
  );
};
