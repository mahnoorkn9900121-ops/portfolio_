import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Globe2, Trash2 } from 'lucide-react';
import { purgeAnalyticsData } from '../../services/api';
import type { AdminRole, AnalyticsDashboardResponse } from '../../types/admin';
import { WorldVisitorMap } from './WorldVisitorMap';

interface AdminAnalyticsProps {
  dashboard: AnalyticsDashboardResponse | null;
  from: string;
  to: string;
  granularity: 'daily' | 'weekly' | 'monthly' | 'yearly';
  userRole: AdminRole;
  onChangeFilter: (next: {
    from: string;
    to: string;
    granularity: 'daily' | 'weekly' | 'monthly' | 'yearly';
  }) => void;
  onRefresh: () => void;
}

const CHART_COLORS = ['#0EA5E9', '#14B8A6', '#0284C7', '#38BDF8', '#0369A1', '#2DD4BF'];

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({
  dashboard,
  from,
  to,
  granularity,
  userRole,
  onChangeFilter,
  onRefresh,
}) => {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [purging, setPurging] = useState(false);
  const [purgeMessage, setPurgeMessage] = useState<string | null>(null);

  const applyPresetDays = (days: number, nextGranularity: 'daily' | 'weekly' | 'monthly' | 'yearly') => {
    const end = new Date();
    const start = days === 0 ? end : new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    onChangeFilter({
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
      granularity: nextGranularity,
    });
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const isTodayPreset = from === todayIso && to === todayIso;

  const filteredSessions = useMemo(() => {
    const rows = dashboard?.recentSessions ?? [];
    if (!selectedCountry) return rows;
    return rows.filter((r) => r.country === selectedCountry);
  }, [dashboard?.recentSessions, selectedCountry]);

  const handlePurge = async (scope: 'older' | 'all') => {
    setPurging(true);
    setPurgeMessage(null);
    try {
      const res = await purgeAnalyticsData({
        scope,
        olderThanDays: scope === 'older' ? 30 : undefined,
      });
      setPurgeMessage(`Removed ${res.deletedSessions} analytics session records.`);
      onRefresh();
    } catch (err) {
      setPurgeMessage(
        err instanceof Error ? err.message : 'Unable to purge analytics records.'
      );
    } finally {
      setPurging(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="studio-card flex flex-col gap-4 rounded-2xl p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPresetDays(0, 'daily')}
            className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors ${
              isTodayPreset
                ? 'border-[#0284C7] bg-sky-100 text-[#0369A1] dark:border-[#38BDF8] dark:bg-sky-950/60 dark:text-[#7DD3FC]'
                : 'border-slate-200 bg-slate-50 text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => applyPresetDays(7, 'daily')}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => applyPresetDays(30, 'daily')}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
          >
            Last 30 Days
          </button>
          <button
            type="button"
            onClick={() => applyPresetDays(90, 'weekly')}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
          >
            90 Days
          </button>
          <button
            type="button"
            onClick={() => applyPresetDays(365, 'monthly')}
            className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
          >
            1 Year
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            <input
              type="date"
              aria-label="Start date"
              value={from}
              onChange={(e) => onChangeFilter({ from: e.target.value, to, granularity })}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-[#0F172A] dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
            />
            <span>to</span>
            <input
              type="date"
              aria-label="End date"
              value={to}
              onChange={(e) => onChangeFilter({ from, to: e.target.value, granularity })}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-[#0F172A] dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
            />
          </div>

          <select
            aria-label="Time series granularity"
            value={granularity}
            onChange={(e) =>
              onChangeFilter({
                from,
                to,
                granularity: e.target.value as 'daily' | 'weekly' | 'monthly' | 'yearly',
              })
            }
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      {/* Main Traffic Chart */}
      <div className="studio-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Visitors, Unique Visitors &amp; Page Views ({granularity})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Filtered from {from} to {to}
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          {dashboard && dashboard.timeSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dashboard.timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.14)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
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
                <Area
                  type="monotone"
                  dataKey="pageViews"
                  name="Page Views"
                  stroke="#14B8A6"
                  fill="#14B8A6"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  name="Sessions"
                  stroke="#0EA5E9"
                  fill="#0EA5E9"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="uniqueVisitors"
                  name="Unique Visitors"
                  stroke="#0369A1"
                  fill="#0369A1"
                  fillOpacity={0.08}
                  strokeWidth={1.8}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
              No visitor data recorded for this date range.
            </div>
          )}
        </div>
      </div>

      {/* Interactive World Map & Country Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="studio-card rounded-2xl p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              <Globe2 className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Geographic Visitor Map</span>
            </h3>
          </div>

          <WorldVisitorMap
            countries={dashboard?.countries ?? []}
            selectedCountry={selectedCountry}
            onSelectCountry={setSelectedCountry}
          />
        </div>

        <div className="studio-card rounded-2xl p-6 lg:col-span-4">
          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Country Breakdown
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Click a country to filter recent sessions below
          </p>

          <div className="mt-4 max-h-80 overflow-y-auto">
            {dashboard && dashboard.countries.length > 0 ? (
              <ul className="divide-y divide-slate-200 text-sm dark:divide-sky-500/15">
                {dashboard.countries.map((c) => {
                  const active = selectedCountry === c.name;
                  return (
                    <li key={`${c.name}-${c.code}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedCountry(active ? null : c.name)}
                        className={`flex w-full items-center justify-between rounded-lg px-2 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-sky-100 text-[#0369A1] dark:bg-sky-950/60 dark:text-[#7DD3FC]'
                            : 'hover:bg-slate-100 dark:hover:bg-[#131D2E]'
                        }`}
                      >
                        <span className="truncate font-medium">
                          {c.name}{' '}
                          {c.code && c.code !== 'XX' && (
                            <span className="ml-1 font-mono text-[11px] opacity-70">
                              {c.code}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-xs tabular-nums">
                          {c.value} · {c.secondary ?? 0} views
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No country records available yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Breakdown Charts: Devices, Browsers, Traffic Sources, Returning vs New */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="studio-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Device Types
          </h3>
          <div className="mt-3 h-44">
            {dashboard && dashboard.devices.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboard.devices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={3}
                  >
                    {dashboard.devices.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="pt-14 text-center text-xs text-slate-500">No device data</p>
            )}
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {(dashboard?.devices ?? []).map((d, idx) => (
              <li key={d.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {d.name}
                </span>
                <span className="font-mono tabular-nums">{d.value}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Browsers &amp; OS
          </h3>
          <div className="mt-3 h-44">
            {dashboard && dashboard.browsers.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.browsers.slice(0, 5)}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} hide />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0284C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="pt-14 text-center text-xs text-slate-500">No browser data</p>
            )}
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {(dashboard?.operatingSystems ?? []).slice(0, 4).map((o) => (
              <li key={o.name} className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>OS: {o.name}</span>
                <span className="font-mono tabular-nums">{o.value}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Traffic Sources
          </h3>
          <div className="mt-3 h-44">
            {dashboard && dashboard.trafficSources.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.trafficSources.slice(0, 5)} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={84}
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0EA5E9" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="pt-14 text-center text-xs text-slate-500">No source data</p>
            )}
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {(dashboard?.trafficSources ?? []).slice(0, 4).map((s) => (
              <li key={s.name} className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="truncate">{s.name}</span>
                <span className="font-mono tabular-nums">{s.value}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            New vs Returning
          </h3>
          <div className="mt-3 h-44">
            {dashboard &&
            dashboard.newVsReturning.some((item) => item.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dashboard.newVsReturning}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={4}
                  >
                    <Cell fill="#0EA5E9" />
                    <Cell fill="#14B8A6" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="pt-14 text-center text-xs text-slate-500">No visitor split yet</p>
            )}
          </div>
          <ul className="mt-2 space-y-1 text-xs">
            {(dashboard?.newVsReturning ?? []).map((item, idx) => (
              <li key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: idx === 0 ? '#0EA5E9' : '#14B8A6' }}
                  />
                  {item.name}
                </span>
                <span className="font-mono tabular-nums">{item.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Anonymous Visitor Sessions Log */}
      <div className="studio-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Anonymous Session Activity Log
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Anonymous session IDs, approximate locations, screen resolution, and dwell duration
            </p>
          </div>

          {userRole === 'super_admin' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={purging}
                onClick={() => handlePurge('older')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Prune &gt; 30d</span>
              </button>
              <button
                type="button"
                disabled={purging}
                onClick={() => handlePurge('all')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Logs</span>
              </button>
            </div>
          )}
        </div>

        {purgeMessage && (
          <p className="mb-3 text-xs font-medium text-[#0369A1] dark:text-[#7DD3FC]">
            {purgeMessage}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
                <th className="py-2.5 pr-3 font-medium">Session ID</th>
                <th className="py-2.5 pr-3 font-medium">Visit Time</th>
                <th className="py-2.5 pr-3 font-medium">Approx Location</th>
                <th className="py-2.5 pr-3 font-medium">Source</th>
                <th className="py-2.5 pr-3 font-medium">Device / Browser / OS</th>
                <th className="py-2.5 pr-3 font-medium">Screen</th>
                <th className="py-2.5 pr-3 font-medium">Sections</th>
                <th className="py-2.5 text-right font-medium">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-sky-500/15">
              {filteredSessions.length > 0 ? (
                filteredSessions.map((sess) => (
                  <tr key={sess.sessionId} className="hover:bg-slate-50/80 dark:hover:bg-[#0F1726]/70">
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[#0F172A] dark:text-[#F8FAFC]">
                      {sess.sessionId.slice(0, 8)}
                      <span className="ml-1.5 text-[10px] text-[#0369A1] dark:text-[#7DD3FC]">
                        {sess.isReturning ? `(#${sess.visitCount})` : 'New'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                      {new Date(sess.firstVisitAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-3 text-[#0F172A] dark:text-[#F8FAFC]">
                      <div>{sess.country}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sess.city !== 'Unknown' ? `${sess.city}, ` : ''}
                        {sess.timezone}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                      {sess.trafficSource}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                      {sess.deviceType} · {sess.browser} · {sess.os}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {sess.screenResolution}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                      <span className="font-mono tabular-nums">{sess.totalPageviews}</span>{' '}
                      <span className="text-[11px] text-slate-500">
                        ({sess.pagesVisited.slice(0, 3).join(', ')})
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                      {sess.totalDurationSeconds}s
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No visitor session logs matching this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
