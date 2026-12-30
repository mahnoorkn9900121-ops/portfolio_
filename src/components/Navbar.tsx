import React, { useEffect, useState } from 'react';
import { Lock, Menu, Moon, Search, Sun, Volume2, VolumeX, X } from 'lucide-react';
import { DEVELOPER_PROFILE } from '../data/profile';
import type { ThemeMode } from '../hooks/useLocalStorage';
import type { CmsProfile } from '../types/cms';
import { playClickSound } from '../utils/soundEffects';
import { MagneticWrapper } from './MagneticButton';
import { PWAInstallButton } from './PWAInstallButton';
import { ScrollProgressBar } from './ScrollProgressBar';

interface NavbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onOpenCommandMenu?: () => void;
  profile?: CmsProfile;
  onOpenAdmin?: () => void;
}

const ALL_NAV_ITEMS = [
  { key: 'hero' as const, label: 'Home', href: '#top' },
  { key: 'about' as const, label: 'About', href: '#about' },
  { key: 'skills' as const, label: 'Skills', href: '#skills' },
  { key: 'projects' as const, label: 'Projects', href: '#projects' },
  { key: 'experience' as const, label: 'Experience', href: '#experience' },
];

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  soundEnabled = false,
  onToggleSound,
  onOpenCommandMenu,
  profile,
  onOpenAdmin,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('#top');
  const [scrolled, setScrolled] = useState(false);

  const displayName = profile?.displayName || DEVELOPER_PROFILE.displayName;
  const navItems = ALL_NAV_ITEMS.filter(
    (item) => profile?.sectionVisibility?.[item.key] !== false
  );

  useEffect(() => {
    const sectionIds = [
      'top',
      'about',
      'skills',
      'projects',
      'certificates',
      'experience',
      'contact',
    ];
    let offsets: Array<{ id: string; top: number }> = [];
    let rafId = 0;

    const measureOffsets = () => {
      offsets = sectionIds
        .map((id) => {
          const el = document.getElementById(id);
          return el ? { id, top: el.offsetTop } : null;
        })
        .filter((entry): entry is { id: string; top: number } => entry !== null);
    };

    const updateActive = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled((prev) => {
        const next = y > 24;
        return prev === next ? prev : next;
      });
      if (offsets.length === 0) measureOffsets();
      const scrollY = y + 150;
      let current = '#top';
      for (const entry of offsets) {
        if (entry.top <= scrollY) {
          current = `#${entry.id}`;
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current));
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    const handleResize = () => {
      measureOffsets();
      handleScroll();
    };

    measureOffsets();
    updateActive();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Lock background scroll while mobile navigation drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const handleLinkClick = () => {
    playClickSound();
    setMobileOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'border-b border-slate-200/90 bg-white/92 shadow-sm backdrop-blur-md dark:border-sky-500/20 dark:bg-[#06090F]/90 dark:shadow-black/60'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <ScrollProgressBar />
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded-md px-1 -ml-1"
        >
          {displayName}
        </a>

        {/* Zone 2: Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-5 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => playClickSound()}
                className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] rounded-sm ${
                  isActive
                    ? 'text-[#0F172A] dark:text-white'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Command Search + Sound + Theme + PWA + Admin + Contact */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenCommandMenu && (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onOpenCommandMenu();
              }}
              aria-label="Open command search (Cmd+K)"
              title="Search portfolio (Cmd+K)"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-2.5 text-xs font-medium text-slate-600 shadow-2xs transition-colors hover:border-[#0284C7]/50 hover:text-[#0F172A] dark:border-white/10 dark:bg-[#0C121E]/90 dark:text-slate-300 dark:hover:border-sky-400/40 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <kbd className="font-mono text-[10px] text-slate-600 dark:text-slate-400">⌘K</kbd>
            </button>
          )}

          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute UI sounds' : 'Enable subtle UI sounds'}
              title={soundEnabled ? 'Sound On (Click to mute)' : 'Sound Muted (Click to enable)'}
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0C121E]/90 dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-[#131D2E] shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playClickSound();
              onToggleTheme();
            }}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0C121E]/90 dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-[#131D2E] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#7DD3FC]" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>

          <PWAInstallButton />

          <a
            href="/admin"
            onClick={(e) => {
              if (onOpenAdmin) {
                e.preventDefault();
                playClickSound();
                setMobileOpen(false);
                onOpenAdmin();
              }
            }}
            aria-label="Open Admin Panel"
            className="inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 sm:px-3 text-xs font-medium text-[#0F172A] shadow-2xs transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E]/90 dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            <Lock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
            <span className="hidden sm:inline">Admin</span>
          </a>

          <MagneticWrapper strength={0.16} className="hidden md:inline-block">
            <a
              href="#contact"
              onClick={() => playClickSound()}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:shadow-lg dark:shadow-sky-500/20 dark:hover:bg-[#0284C7] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#06090F]"
            >
              Contact
            </a>
          </MagneticWrapper>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/90 text-slate-900 transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0C121E]/90 dark:text-white dark:hover:bg-[#131D2E] lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-5 shadow-lg transition-opacity duration-150 dark:border-sky-500/20 dark:bg-[#0B111C] lg:hidden"
        >
            <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
              {navItems.map((item) => {
                const isActive = activeSection === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={handleLinkClick}
                    className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2.5 text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-sky-50 text-[#0284C7] dark:bg-sky-950/50 dark:text-[#38BDF8]'
                        : 'text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#131D2E]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-slate-600 dark:text-slate-400">Jump</span>
                  </a>
                );
              })}

              {onOpenCommandMenu && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenCommandMenu();
                  }}
                  className="flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2.5 text-left text-base font-medium text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#131D2E]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                    <span>Quick Search</span>
                  </span>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400">⌘K</span>
                </button>
              )}

              {onToggleSound && (
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2.5 text-left text-base font-medium text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#131D2E] sm:hidden"
                >
                  <span className="inline-flex items-center gap-2">
                    {soundEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    )}
                    <span>UI Sound Effects</span>
                  </span>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    {soundEnabled ? 'On' : 'Off'}
                  </span>
                </button>
              )}

              <div className="my-3 border-t border-slate-200 dark:border-sky-500/15" />

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <a
                  href="/admin"
                  onClick={(e) => {
                    if (onOpenAdmin) {
                      e.preventDefault();
                      setMobileOpen(false);
                      onOpenAdmin();
                    }
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:border-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E] dark:text-white whitespace-nowrap"
                >
                  <Lock className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>Admin</span>
                </a>

                <a
                  href="#contact"
                  onClick={handleLinkClick}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#0284C7] px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:text-white dark:hover:bg-[#0284C7] whitespace-nowrap"
                >
                  Contact
                </a>
              </div>
            </nav>
        </div>
      )}
    </header>
  );
};
