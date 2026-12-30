import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeferredSection } from './components/DeferredSection';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { Preloader } from './components/Preloader';
import type { EnrichedRepo } from './components/ProjectsSection';
import { DEVELOPER_PROFILE, SKILL_CATEGORIES } from './data/profile';
import { useLenisSmoothScroll } from './hooks/useLenisSmoothScroll';
import { useLocalStorage, useTheme } from './hooks/useLocalStorage';
import {
  getAnalyticsConsent,
  PortfolioAnalyticsTracker,
  setAnalyticsConsent,
  type ConsentChoice,
} from './services/analytics';
import { fetchPublicPortfolio, trackConversionEvent } from './services/api';
import { fetchGitHubPortfolio, GitHubApiError } from './services/github';
import type { CmsProject, PublicPortfolioPayload } from './types/cms';
import type {
  GitHubErrorInfo,
  GitHubPortfolioData,
  PortfolioPreferences,
} from './types/github';
import { isSoundEnabled, setSoundEnabled } from './utils/soundEffects';

const AdminApp = lazy(() => import('./components/admin/AdminApp'));
const AboutSection = lazy(() =>
  import('./components/AboutSection').then((m) => ({ default: m.AboutSection }))
);
const SkillsSection = lazy(() =>
  import('./components/SkillsSection').then((m) => ({ default: m.SkillsSection }))
);
const ProjectsSection = lazy(() =>
  import('./components/ProjectsSection').then((m) => ({ default: m.ProjectsSection }))
);
const ExperienceSection = lazy(() =>
  import('./components/ExperienceSection').then((m) => ({ default: m.ExperienceSection }))
);
const CertificatesSection = lazy(() =>
  import('./components/CertificatesSection').then((m) => ({ default: m.CertificatesSection }))
);
const ContactSection = lazy(() =>
  import('./components/ContactSection').then((m) => ({ default: m.ContactSection }))
);
const Footer = lazy(() =>
  import('./components/Footer').then((m) => ({ default: m.Footer }))
);
const ProjectModal = lazy(() =>
  import('./components/ProjectModal').then((m) => ({ default: m.ProjectModal }))
);
const CommandMenu = lazy(() =>
  import('./components/CommandMenu').then((m) => ({ default: m.CommandMenu }))
);
const PortfolioChatbot = lazy(() =>
  import('./components/PortfolioChatbot').then((m) => ({ default: m.PortfolioChatbot }))
);
const AnalyticsConsentBanner = lazy(() =>
  import('./components/AnalyticsConsentBanner').then((m) => ({
    default: m.AnalyticsConsentBanner,
  }))
);
const OfflineIndicator = lazy(() =>
  import('./components/OfflineIndicator').then((m) => ({ default: m.OfflineIndicator }))
);
const CustomCursor = lazy(() =>
  import('./components/CustomCursor').then((m) => ({ default: m.CustomCursor }))
);
const NotFoundPage = lazy(() =>
  import('./components/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const DEFAULT_PREFERENCES: PortfolioPreferences = {
  viewMode: 'grid',
  defaultSort: 'updated',
  showOnlyLiveDemos: false,
  showActivityFeed: true,
};

type RouteKind = 'portfolio' | 'admin' | 'not_found';

function classifyRoute(pathname: string): RouteKind {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname === '/' || pathname === '' || pathname === '/index.html') {
    return 'portfolio';
  }
  return 'not_found';
}

const CV_PDF_URL = '/assets/aistudio/Mahnoor_Rehman_CV12_7e5bf557.pdf';
const CV_DOWNLOAD_NAME = 'Mahnoor_Rehman_CV.pdf';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [routeKind, setRouteKind] = useState<RouteKind>(() =>
    typeof window === 'undefined' ? 'portfolio' : classifyRoute(window.location.pathname)
  );
  const routeIsAdmin = routeKind === 'admin';
  const routeIsNotFound = routeKind === 'not_found';

  const [prefs, setPrefs] = useLocalStorage<PortfolioPreferences>(
    'mk_portfolio_prefs',
    DEFAULT_PREFERENCES
  );

  const [cmsData, setCmsData] = useState<PublicPortfolioPayload | null>(null);
  const [githubData, setGithubData] = useState<GitHubPortfolioData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<GitHubErrorInfo | null>(null);
  const [selectedRepo, setSelectedRepo] = useState<EnrichedRepo | null>(null);
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);
  const [chatOpenSignal, setChatOpenSignal] = useState(0);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const [consentChoice, setConsentChoice] = useState<ConsentChoice>(() =>
    getAnalyticsConsent()
  );
  const [showConsentPrompt, setShowConsentPrompt] = useState(false);
  const [idleWidgetsReady, setIdleWidgetsReady] = useState(false);
  const [analyticsIds, setAnalyticsIds] = useState<{
    sessionId: string;
    visitorId: string;
  } | null>(null);

  const trackerRef = useRef<PortfolioAnalyticsTracker | null>(null);

  useEffect(() => {
    if (routeIsAdmin) return;
    let cancelled = false;
    const activate = () => {
      if (!cancelled) setIdleWidgetsReady(true);
    };

    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | undefined;
    let timerId: number | undefined;
    if (typeof idleWin.requestIdleCallback === 'function') {
      idleId = idleWin.requestIdleCallback(activate, { timeout: 1400 });
    } else {
      timerId = window.setTimeout(activate, 1200);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined) idleWin.cancelIdleCallback?.(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [routeIsAdmin]);

  useLenisSmoothScroll(
    !routeIsAdmin &&
      !routeIsNotFound &&
      !selectedRepo &&
      !commandMenuOpen
  );

  useEffect(() => {
    const onPopState = () => setRouteKind(classifyRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Command Menu
  useEffect(() => {
    if (routeIsAdmin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [routeIsAdmin]);

  const navigateTo = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRouteKind(classifyRoute(path));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const loadCms = useCallback(async (signal?: AbortSignal) => {
    try {
      const payload = await fetchPublicPortfolio(signal);
      setCmsData(payload);
    } catch {
      // Static defaults remain active if backend fetch fails temporarily
    }
  }, []);

  const loadPortfolio = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchGitHubPortfolio({ forceRefresh, signal });
        setGithubData(result);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (err instanceof GitHubApiError) {
          setError(err.info);
        } else {
          setError({
            message:
              err instanceof Error
                ? err.message
                : 'Unable to reach GitHub API. Please check your connection and retry.',
            isRateLimited: false,
            resetAt: null,
          });
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCms(controller.signal);
    loadPortfolio(false, controller.signal);
    return () => controller.abort();
  }, [loadCms, loadPortfolio]);

  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute(
        'content',
        routeIsAdmin || routeIsNotFound ? 'noindex, nofollow' : 'index, follow'
      );
    }

    const canonicalUrl = `${window.location.origin}${
      window.location.pathname === '/index.html' ? '/' : window.location.pathname
    }`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);

    if (routeIsNotFound) {
      document.title = '404 — Mahnoor Portfolio';
      return;
    }
    if (!cmsData?.profile) return;
    if (routeIsAdmin) {
      document.title = `Admin Console — ${cmsData.profile.displayName}`;
      return;
    }
    if (cmsData.profile.seoTitle) {
      document.title = cmsData.profile.seoTitle;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', cmsData.profile.seoTitle);
    }
    if (cmsData.profile.seoDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', cmsData.profile.seoDescription);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', cmsData.profile.seoDescription);
    }
  }, [cmsData, routeIsAdmin, routeIsNotFound]);

  useEffect(() => {
    if (routeIsAdmin || routeIsNotFound) {
      trackerRef.current?.stop();
      setAnalyticsIds(null);
      setShowConsentPrompt(false);
      return;
    }

    const settings = cmsData?.settings;
    if (!settings) return;

    if (!settings.analyticsEnabled) {
      trackerRef.current?.stop();
      setAnalyticsIds(null);
      setShowConsentPrompt(false);
      return;
    }

    const dntEnabled = settings.respectDnt && navigator.doNotTrack === '1';
    if (dntEnabled) {
      trackerRef.current?.stop();
      setAnalyticsIds(null);
      setShowConsentPrompt(false);
      return;
    }

    if (settings.consentRequired && consentChoice === null) {
      setAnalyticsIds(null);
      setShowConsentPrompt(true);
      return;
    }

    if (consentChoice === 'declined') {
      trackerRef.current?.stop();
      setAnalyticsIds(null);
      setShowConsentPrompt(false);
      return;
    }

    setShowConsentPrompt(false);
    if (!trackerRef.current) {
      trackerRef.current = new PortfolioAnalyticsTracker();
    }
    trackerRef.current.start();
    setAnalyticsIds(trackerRef.current.getIds());

    return () => {
      trackerRef.current?.stop();
      setAnalyticsIds(null);
    };
  }, [cmsData?.settings, consentChoice, routeIsAdmin, routeIsNotFound]);

  useEffect(() => {
    if (routeIsAdmin || routeIsNotFound) return;
    const settings = cmsData?.settings;
    if (!settings?.analyticsEnabled) return;
    if (settings.consentRequired && consentChoice !== 'accepted') return;

    const sectionMapping: Array<[string, string]> = [
      ['top', 'Hero'],
      ['about', 'About Me'],
      ['skills', 'Skills & Stack'],
      ['projects', 'Projects Portfolio'],
      ['experience', 'Experience'],
      ['certificates', 'Certificates'],
      ['contact', 'Contact'],
    ];

    let lastRecorded = 'Hero';
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            const match = sectionMapping.find(([id]) => id === entry.target.id);
            if (match && match[1] !== lastRecorded) {
              lastRecorded = match[1];
              void trackerRef.current?.trackSection(match[1], `/#${match[0]}`);
            }
          }
        }
      },
      { threshold: [0.35] }
    );

    const observeSections = () => {
      for (const [id] of sectionMapping) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    };

    observeSections();
    const onSectionMounted = () => observeSections();
    window.addEventListener('portfolio-section-mounted', onSectionMounted);

    return () => {
      window.removeEventListener('portfolio-section-mounted', onSectionMounted);
      observer.disconnect();
    };
  }, [cmsData?.settings, consentChoice, routeIsAdmin, routeIsNotFound]);

  const handleAcceptConsent = () => {
    setAnalyticsConsent('accepted');
    setConsentChoice('accepted');
    setShowConsentPrompt(false);
  };

  const handleDeclineConsent = () => {
    setAnalyticsConsent('declined');
    setConsentChoice('declined');
    setShowConsentPrompt(false);
    trackerRef.current?.stop();
  };

  const handleResetConsent = () => {
    setShowConsentPrompt(true);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundEnabledState(next);
  };

  const handleRefresh = useCallback(() => {
    loadPortfolio(true);
    loadCms();
  }, [loadPortfolio, loadCms]);

  const effectiveSkills = useMemo(() => {
    if (cmsData?.skills?.length) return cmsData.skills;
    return SKILL_CATEGORIES.map((cat, idx) => ({
      id: cat.id,
      title: cat.title,
      summary: cat.summary,
      icon: cat.icon,
      sortOrder: idx,
      items: cat.items.map((item) => ({
        name: item.name,
        detail: item.detail,
        level: item.level ?? 0,
        showProficiency: item.showProficiency ?? false,
        icon: item.icon,
      })),
    }));
  }, [cmsData?.skills]);

  const handleTrackCvDownload = useCallback(() => {
    const labelName = cmsData?.profile?.displayName || DEVELOPER_PROFILE.displayName;
    trackConversionEvent({
      eventType: 'cv_download',
      label: `${labelName} CV PDF`,
    }).catch(() => undefined);
  }, [cmsData?.profile?.displayName]);

  const handleDownloadCv = useCallback(() => {
    const link = document.createElement('a');
    link.href = CV_PDF_URL;
    link.download = CV_DOWNLOAD_NAME;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    handleTrackCvDownload();
  }, [handleTrackCvDownload]);

  const handleSelectProjectFromCommand = useCallback(
    (proj: CmsProject) => {
      const matchingGithub = githubData?.repos.find(
        (r) => r.name.toLowerCase() === proj.repoName.toLowerCase()
      );
      if (matchingGithub) {
        setSelectedRepo({
          ...matchingGithub,
          name: proj.title || matchingGithub.name,
          description: proj.description || matchingGithub.description,
          homepage: proj.liveUrl || matchingGithub.homepage,
          html_url: proj.githubUrl || matchingGithub.html_url,
          language: proj.language || matchingGithub.language,
          customImageUrl: proj.imageUrl,
          cmsFeatured: proj.featured,
          category: proj.category,
          status: proj.status,
          features: proj.features,
          challenges: proj.challenges,
          solution: proj.solution,
          learningOutcomes: proj.learningOutcomes,
          screenshots: proj.screenshots,
        });
      } else {
        setSelectedRepo({
          id: -1,
          name: proj.title,
          full_name: `${DEVELOPER_PROFILE.handle}/${proj.repoName || proj.title}`,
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
          isCustom: proj.source === 'custom',
          category: proj.category,
          status: proj.status,
          features: proj.features,
          challenges: proj.challenges,
          solution: proj.solution,
          learningOutcomes: proj.learningOutcomes,
          screenshots: proj.screenshots,
        });
      }
    },
    [githubData?.repos]
  );

  if (routeIsAdmin) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600 dark:bg-[#06090F] dark:text-slate-300">
            Loading Admin Console...
          </div>
        }
      >
        <AdminApp
          theme={theme}
          onToggleTheme={toggleTheme}
          onBackToPortfolio={() => {
            loadCms();
            navigateTo('/');
          }}
        />
      </Suspense>
    );
  }

  if (routeIsNotFound) {
    return (
      <>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600 dark:bg-[#06090F] dark:text-slate-300">
              Loading page...
            </div>
          }
        >
          <NotFoundPage
            onGoHome={() => navigateTo('/')}
            onOpenCommandMenu={() => setCommandMenuOpen(true)}
          />
        </Suspense>
        {commandMenuOpen && (
          <Suspense fallback={null}>
            <CommandMenu
              open={commandMenuOpen}
              onClose={() => setCommandMenuOpen(false)}
              projects={cmsData?.projects ?? []}
              skills={effectiveSkills}
              theme={theme}
              soundEnabled={soundEnabled}
              onToggleTheme={toggleTheme}
              onToggleSound={handleToggleSound}
              onDownloadCv={handleDownloadCv}
              onOpenAdmin={() => navigateTo('/admin')}
              onOpenAiChat={() => {
                navigateTo('/');
                setChatOpenSignal((n) => n + 1);
              }}
              onSelectProject={(proj) => {
                navigateTo('/');
                handleSelectProjectFromCommand(proj);
              }}
            />
          </Suspense>
        )}
      </>
    );
  }

  const vis = cmsData?.profile.sectionVisibility;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors duration-200 dark:bg-[#06090F] dark:text-[#F8FAFC]">
      <Preloader />
      {idleWidgetsReady && (
        <Suspense fallback={null}>
          <CustomCursor />
        </Suspense>
      )}

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0284C7] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar
          theme={theme}
          onToggleTheme={toggleTheme}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenCommandMenu={() => setCommandMenuOpen(true)}
          profile={cmsData?.profile}
          onOpenAdmin={() => navigateTo('/admin')}
        />

        <main id="main-content">
          {vis?.hero !== false && (
            <HeroSection
              data={githubData}
              loading={loading}
              theme={theme}
              profile={cmsData?.profile}
              cvUrl={CV_PDF_URL}
              cvDownloadName={CV_DOWNLOAD_NAME}
              onDownloadCv={handleTrackCvDownload}
            />
          )}

          {vis?.about !== false && (
            <Suspense fallback={<div id="about" className="min-h-[360px]" aria-hidden="true" />}>
              <AboutSection
                profile={cmsData?.profile}
                avatarUrl={githubData?.user?.avatar_url}
                projectsCount={githubData?.user?.public_repos ?? githubData?.repos.length ?? 0}
                liveDemosCount={githubData?.liveDemoCount ?? 0}
                cvUrl={CV_PDF_URL}
                cvDownloadName={CV_DOWNLOAD_NAME}
                onDownloadCv={handleTrackCvDownload}
              />
            </Suspense>
          )}

          {vis?.skills !== false && (
            <DeferredSection id="skills" minHeightClass="min-h-[560px]">
              <Suspense fallback={<div id="skills" className="min-h-[560px]" aria-hidden="true" />}>
                <SkillsSection skills={cmsData?.skills} theme={theme} />
              </Suspense>
            </DeferredSection>
          )}

          {vis?.projects !== false && (
            <DeferredSection id="projects" minHeightClass="min-h-[620px]">
              <Suspense fallback={<div id="projects" className="min-h-[620px]" aria-hidden="true" />}>
                <ProjectsSection
                  repos={githubData?.repos ?? []}
                  cmsProjects={cmsData?.projects}
                  loading={loading}
                  error={error}
                  prefs={prefs}
                  onUpdatePrefs={setPrefs}
                  onRetry={handleRefresh}
                  onSelectRepo={setSelectedRepo}
                  sessionId={analyticsIds?.sessionId}
                  visitorId={analyticsIds?.visitorId}
                />
              </Suspense>
            </DeferredSection>
          )}

          {vis?.experience !== false && (
            <DeferredSection id="experience" minHeightClass="min-h-[420px]">
              <Suspense fallback={<div id="experience" className="min-h-[420px]" aria-hidden="true" />}>
                <ExperienceSection experience={cmsData?.experience} />
              </Suspense>
            </DeferredSection>
          )}

          {vis?.certificates !== false && (
            <DeferredSection id="certificates" minHeightClass="min-h-[280px]">
              <Suspense fallback={<div id="certificates" className="min-h-[280px]" aria-hidden="true" />}>
                <CertificatesSection
                  certificates={cmsData?.certificates}
                  onOpenAdmin={() => navigateTo('/admin')}
                />
              </Suspense>
            </DeferredSection>
          )}

          {vis?.contact !== false && (
            <DeferredSection id="contact" minHeightClass="min-h-[480px]">
              <Suspense fallback={<div id="contact" className="min-h-[480px]" aria-hidden="true" />}>
                <ContactSection theme={theme} profile={cmsData?.profile} />
              </Suspense>
            </DeferredSection>
          )}
        </main>

        <Suspense fallback={<footer className="min-h-[160px]" aria-hidden="true" />}>
          <Footer
            theme={theme}
            onToggleTheme={toggleTheme}
            profile={cmsData?.profile}
            onOpenAdmin={() => navigateTo('/admin')}
            onResetConsent={
              cmsData?.settings.analyticsEnabled ? handleResetConsent : undefined
            }
          />
        </Suspense>

        {selectedRepo && (
          <Suspense fallback={null}>
            <ProjectModal
              repo={selectedRepo}
              onClose={() => setSelectedRepo(null)}
            />
          </Suspense>
        )}

        {commandMenuOpen && (
          <Suspense fallback={null}>
            <CommandMenu
              open={commandMenuOpen}
              onClose={() => setCommandMenuOpen(false)}
              projects={cmsData?.projects ?? []}
              skills={effectiveSkills}
              theme={theme}
              soundEnabled={soundEnabled}
              onToggleTheme={toggleTheme}
              onToggleSound={handleToggleSound}
              onDownloadCv={handleDownloadCv}
              onOpenAdmin={() => navigateTo('/admin')}
              onOpenAiChat={() => setChatOpenSignal((n) => n + 1)}
              onSelectProject={handleSelectProjectFromCommand}
            />
          </Suspense>
        )}

        {showConsentPrompt && cmsData?.settings.consentBannerText && (
          <Suspense fallback={null}>
            <AnalyticsConsentBanner
              text={cmsData.settings.consentBannerText}
              onAccept={handleAcceptConsent}
              onDecline={handleDeclineConsent}
            />
          </Suspense>
        )}

        {(idleWidgetsReady || chatOpenSignal > 0) && (
          <>
            <Suspense fallback={null}>
              <OfflineIndicator />
            </Suspense>

            <Suspense fallback={null}>
              <PortfolioChatbot
                displayName={cmsData?.profile.displayName || DEVELOPER_PROFILE.displayName}
                externalOpenSignal={chatOpenSignal}
                sessionId={analyticsIds?.sessionId}
                visitorId={analyticsIds?.visitorId}
                hasBottomBanner={Boolean(
                  showConsentPrompt && cmsData?.settings.consentBannerText
                )}
              />
            </Suspense>
          </>
        )}
    </div>
  );
}
