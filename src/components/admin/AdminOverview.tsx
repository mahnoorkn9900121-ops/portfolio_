import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Eye,
  FileDown,
  FolderGit2,
  Globe2,
  Mail,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import type { AnalyticsDashboardResponse } from '../../types/admin';
import { AnimatedCounter } from '../AnimatedCounter';

interface AdminOverviewProps {
  dashboard: AnalyticsDashboardResponse | null;
  githubRepoCount: number;
  loading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: 'analytics' | 'live' | 'cms' | 'messages') => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  dashboard,
  githubRepoCount,
  loading,
  onRefresh,
  onNavigateTab,
}) => {
  const ov = dashboard?.overview;

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Portfolio Executive Summary
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real visitor sessions, section engagement, GitHub repositories, and inbox activity.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Visitors</span>
            <Users className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.totalVisitors ?? 0} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Unique: <span className="font-mono tabular-nums">{ov?.uniqueVisitors ?? 0}</span> · Returning:{' '}
            <span className="font-mono tabular-nums">{ov?.returningVisitors ?? 0}</span>
          </p>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Page Views</span>
            <Eye className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.totalPageViews ?? 0} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Avg dwell: <span className="font-mono tabular-nums">{ov?.avgSessionDurationSeconds ?? 0}s</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('live')}
          className="studio-card rounded-2xl p-5 text-left transition-colors hover:border-[#0EA5E9]/60"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Currently Online</span>
            <Activity className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.onlineNow ?? 0} />
          </p>
          <p className="mt-1 text-xs text-[#0369A1] dark:text-[#38BDF8]">
            Inspect live visitor stream →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('messages')}
          className="studio-card rounded-2xl p-5 text-left transition-colors hover:border-[#0EA5E9]/60"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Contact Messages</span>
            <Mail className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.totalMessages ?? 0} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Unread:{' '}
            <span className="font-mono font-semibold tabular-nums text-[#0284C7] dark:text-[#38BDF8]">
              {ov?.unreadMessages ?? 0}
            </span>
          </p>
        </button>
      </div>

      {/* Conversion & AI Engagement Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>CV / Resume Downloads</span>
            <FileDown className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.cvDownloads ?? 0} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Generated PDF exports tracked in active window
          </p>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>AI Chatbot Interactions</span>
            <MessageSquare className="h-4 w-4 text-[#14B8A6] dark:text-[#2DD4BF]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.chatbotInteractions ?? 0} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            RAG assistant prompts answered live
          </p>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Project Inspection Clicks</span>
            <MousePointerClick className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.projectClicks ?? 0} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Case study opens and live demo launches
          </p>
        </div>
      </div>

      {/* Period Comparison & Portfolio Asset Counts */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="studio-card rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Daily (24h)
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.dailyVisitors ?? 0} />
          </p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Weekly (7d)
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.weeklyVisitors ?? 0} />
          </p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Monthly (30d)
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.monthlyVisitors ?? 0} />
          </p>
        </div>

        <div className="studio-card rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Yearly (365d)
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.yearlyVisitors ?? 0} />
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('cms')}
          className="studio-card rounded-xl p-4 text-left transition-colors hover:border-[#0EA5E9]/60"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>CMS Projects</span>
            <FolderGit2 className="h-3.5 w-3.5" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={ov?.totalProjects ?? 0} />
          </p>
        </button>

        <div className="studio-card rounded-xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>GitHub Repos</span>
            <UserCheck className="h-3.5 w-3.5" />
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            <AnimatedCounter value={githubRepoCount} />
          </p>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="studio-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Visitor &amp; Page View Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Traffic recorded across the active date window
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-xs font-medium text-[#0369A1] hover:underline dark:text-[#38BDF8]"
            >
              Deep Analytics →
            </button>
          </div>

          <div className="h-64 w-full">
            {dashboard && dashboard.timeSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboard.timeSeries}>
                  <defs>
                    <linearGradient id="ovVisitors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="ovViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.14)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C121E',
                      border: '1px solid rgba(14,165,233,0.3)',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pageViews"
                    name="Page Views"
                    stroke="#14B8A6"
                    strokeWidth={2}
                    fill="url(#ovViews)"
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    name="Visitors"
                    stroke="#0EA5E9"
                    strokeWidth={2}
                    fill="url(#ovVisitors)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
                No recorded visits in this range yet. Visit the public portfolio to generate live analytics.
              </div>
            )}
          </div>
        </div>

        <div className="studio-card rounded-2xl p-6 lg:col-span-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Most Visited Sections
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Portfolio section views measured via visitor scroll &amp; navigation
            </p>
          </div>

          <div className="h-64 w-full">
            {dashboard && dashboard.popularPages.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dashboard.popularPages.slice(0, 6)}
                  layout="vertical"
                  margin={{ left: 10, right: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.14)" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C121E',
                      border: '1px solid rgba(14,165,233,0.3)',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" name="Section Views" fill="#0EA5E9" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
                No section engagement recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Summary Strip: Top Locations & Traffic Sources */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="studio-card rounded-2xl p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              <Globe2 className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Top Visitor Locations</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Approximate Geo</span>
          </div>
          {dashboard && dashboard.countries.length > 0 ? (
            <ul className="divide-y divide-slate-200 text-sm dark:divide-sky-500/15">
              {dashboard.countries.slice(0, 5).map((item) => (
                <li key={item.name} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.name}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {item.value} visitors
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No location records in the active period.
            </p>
          )}
        </div>

        <div className="studio-card rounded-2xl p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Top Traffic Sources
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Referrers</span>
          </div>
          {dashboard && dashboard.trafficSources.length > 0 ? (
            <ul className="divide-y divide-slate-200 text-sm dark:divide-sky-500/15">
              {dashboard.trafficSources.slice(0, 5).map((item) => (
                <li key={item.name} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.name}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {item.value} sessions
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No referrer records in the active period.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
