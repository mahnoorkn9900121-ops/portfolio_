import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import type { AdminUser } from '../../types/admin';

export type AdminTab =
  | 'overview'
  | 'analytics'
  | 'live'
  | 'cms'
  | 'messages'
  | 'settings';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  user: AdminUser;
  unreadMessages: number;
  onlineCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToPortfolio: () => void;
  onLogout: () => void;
  idleWarningSeconds: number | null;
  onStaySignedIn: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics & Map', icon: BarChart3 },
  { id: 'live', label: 'Live Visitors', icon: Activity },
  { id: 'cms', label: 'Portfolio CMS', icon: FolderKanban },
  { id: 'messages', label: 'Contact Inbox', icon: Mail },
  { id: 'settings', label: 'Security & Settings', icon: Settings },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  onSelectTab,
  user,
  unreadMessages,
  onlineCount,
  theme,
  onToggleTheme,
  onBackToPortfolio,
  onLogout,
  idleWarningSeconds,
  onStaySignedIn,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeLabel =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-sky-500/20">
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Admin Console
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Portfolio Operations
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 lg:hidden dark:text-slate-300 dark:hover:bg-[#131D2E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin Navigation" className="mt-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#0284C7] text-white shadow-xs dark:bg-[#0EA5E9] dark:text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-[#131D2E] dark:hover:text-[#F8FAFC]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>

                {item.id === 'messages' && unreadMessages > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-sky-100 text-[#0369A1] dark:bg-sky-950/60 dark:text-[#7DD3FC]'
                    }`}
                  >
                    {unreadMessages}
                  </span>
                )}

                {item.id === 'live' && onlineCount > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {onlineCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-sky-500/20">
        <div className="rounded-xl bg-slate-100 px-3 py-2.5 dark:bg-[#0F1726]">
          <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {user.name}
          </p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            {user.email}
          </p>
          <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
            {user.role === 'super_admin' ? 'Super Admin' : 'Editor'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Live Site</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-red-300 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors dark:bg-[#06090F] dark:text-[#F8FAFC]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Desktop Fixed Sidebar + Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-[#F1F5F9] transition-transform duration-200 dark:border-sky-500/20 dark:bg-[#0A101B] lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content Shell */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-[#F8FAFC]/90 backdrop-blur-md dark:border-sky-500/20 dark:bg-[#06090F]/90">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin navigation"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F172A] lg:hidden dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC]"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Admin Console
                </p>
                <h1 className="font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
                  {activeLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onBackToPortfolio}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033] whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Portfolio</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[#38BDF8]" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        {idleWarningSeconds !== null && (
          <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
              <span>
                Session inactivity timeout warning: signing out automatically in{' '}
                <strong className="font-mono tabular-nums">{idleWarningSeconds}s</strong>.
              </span>
              <button
                type="button"
                onClick={onStaySignedIn}
                className="rounded-md bg-amber-900 px-3 py-1 font-medium text-white hover:bg-amber-800 dark:bg-amber-600"
              >
                Keep Session Active
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};
