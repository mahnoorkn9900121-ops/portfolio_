import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import {
  fetchAdminAuthStatus,
  fetchAnalyticsDashboard,
  logoutAdmin,
} from '../../services/api';
import { fetchGitHubPortfolio } from '../../services/github';
import type {
  AdminUser,
  AnalyticsDashboardResponse,
  LiveVisitorEntry,
} from '../../types/admin';
import { AdminAnalytics } from './AdminAnalytics';
import { AdminCms } from './AdminCms';
import { AdminGate } from './AdminGate';
import { AdminLayout, type AdminTab } from './AdminLayout';
import { AdminLiveMonitor } from './AdminLiveMonitor';
import { AdminMessages } from './AdminMessages';
import { AdminOverview } from './AdminOverview';
import { AdminSettingsAndSecurity } from './AdminSettingsAndSecurity';

interface AdminAppProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToPortfolio: () => void;
}

export const AdminApp: React.FC<AdminAppProps> = ({
  theme,
  onToggleTheme,
  onBackToPortfolio,
}) => {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [hasAdmins, setHasAdmins] = useState(true);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [inactivityMinutes, setInactivityMinutes] = useState(30);
  const [idleWarningSeconds, setIdleWarningSeconds] = useState<number | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AnalyticsDashboardResponse | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [githubRepoCount, setGithubRepoCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const [liveVisitors, setLiveVisitors] = useState<LiveVisitorEntry[]>([]);
  const [sseConnected, setSseConnected] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [filter, setFilter] = useState<{
    from: string;
    to: string;
    granularity: 'daily' | 'weekly' | 'monthly' | 'yearly';
  }>({
    from: thirtyDaysAgoIso,
    to: todayIso,
    granularity: 'daily',
  });

  const lastActivityRef = useRef<number>(Date.now());

  const checkSession = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const status = await fetchAdminAuthStatus();
      setHasAdmins(status.hasAdmins);
      setUser(status.authenticated ? status.user : null);
      setInactivityMinutes(status.inactivityTimeoutMinutes || 30);
    } catch {
      setUser(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoadingDashboard(true);
    try {
      const data = await fetchAnalyticsDashboard(filter);
      setDashboard(data);
      setUnreadMessages(data.overview.unreadMessages);
    } catch (err) {
      if ((err as { status?: number })?.status === 401) {
        setUser(null);
      }
    } finally {
      setLoadingDashboard(false);
    }
  }, [user, filter]);

  useEffect(() => {
    if (user) {
      void loadDashboard();
    }
  }, [user, loadDashboard]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetchGitHubPortfolio({ signal: controller.signal })
      .then((res) => setGithubRepoCount(res.user.public_repos ?? res.repos.length))
      .catch(() => {});
    return () => controller.abort();
  }, [user]);

  // Real-Time SSE subscription for Live Visitors
  useEffect(() => {
    if (!user) {
      setLiveVisitors([]);
      setSseConnected(false);
      return;
    }

    const es = new EventSource('/api/admin/analytics/live', {
      withCredentials: true,
    });

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);
    es.addEventListener('snapshot', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as {
          visitors: LiveVisitorEntry[];
        };
        setLiveVisitors(parsed.visitors || []);
      } catch {
        // ignore parse glitch
      }
    });

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [user]);

  const handleLogout = useCallback(async () => {
    await logoutAdmin();
    setUser(null);
    setIdleWarningSeconds(null);
  }, []);

  // Client-side inactivity tracker synced with server session timeout
  useEffect(() => {
    if (!user) return;

    const bumpActivity = () => {
      lastActivityRef.current = Date.now();
      setIdleWarningSeconds(null);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll'] as const;
    events.forEach((evt) => window.addEventListener(evt, bumpActivity, { passive: true }));

    const timer = window.setInterval(() => {
      const timeoutMs = Math.max(5, inactivityMinutes) * 60 * 1000;
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        void handleLogout();
      } else if (remaining <= 60_000) {
        setIdleWarningSeconds(Math.ceil(remaining / 1000));
      } else {
        setIdleWarningSeconds(null);
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, bumpActivity));
      window.clearInterval(timer);
    };
  }, [user, inactivityMinutes, handleLogout]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600 dark:bg-[#06090F] dark:text-slate-300">
        Verifying administrator session...
      </div>
    );
  }

  if (!user) {
    return (
      <AdminGate
        hasAdmins={hasAdmins}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onAuthenticated={({ user: authed, inactivityTimeoutMinutes }) => {
          setUser(authed);
          setHasAdmins(true);
          setInactivityMinutes(inactivityTimeoutMinutes);
          lastActivityRef.current = Date.now();
        }}
        onBackToPortfolio={onBackToPortfolio}
      />
    );
  }

  return (
    <AdminLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      user={user}
      unreadMessages={unreadMessages}
      onlineCount={liveVisitors.length}
      theme={theme}
      onToggleTheme={onToggleTheme}
      onBackToPortfolio={onBackToPortfolio}
      onLogout={() => void handleLogout()}
      idleWarningSeconds={idleWarningSeconds}
      onStaySignedIn={() => {
        lastActivityRef.current = Date.now();
        setIdleWarningSeconds(null);
        void loadDashboard();
      }}
    >
      {activeTab === 'overview' && (
        <AdminOverview
          dashboard={dashboard}
          githubRepoCount={githubRepoCount}
          loading={loadingDashboard}
          onRefresh={() => void loadDashboard()}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      )}

      {activeTab === 'analytics' && (
        <AdminAnalytics
          dashboard={dashboard}
          from={filter.from}
          to={filter.to}
          granularity={filter.granularity}
          userRole={user.role}
          onChangeFilter={setFilter}
          onRefresh={() => void loadDashboard()}
        />
      )}

      {activeTab === 'live' && (
        <AdminLiveMonitor visitors={liveVisitors} connected={sseConnected} />
      )}

      {activeTab === 'cms' && (
        <AdminCms onCmsChanged={() => void loadDashboard()} />
      )}

      {activeTab === 'messages' && (
        <AdminMessages onCountsChanged={(count) => setUnreadMessages(count)} />
      )}

      {activeTab === 'settings' && (
        <AdminSettingsAndSecurity
          currentUser={user}
          from={filter.from}
          to={filter.to}
          granularity={filter.granularity}
          onUserUpdated={setUser}
          onSettingsUpdated={(s) =>
            setInactivityMinutes(s.inactivityTimeoutMinutes)
          }
          onDataRestored={() => void loadDashboard()}
        />
      )}
    </AdminLayout>
  );
};

export default AdminApp;
