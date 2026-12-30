import React, { useMemo } from 'react';
import { Activity, ExternalLink, FolderGit2, GitCommit, Github, Globe, Layers } from 'lucide-react';
import {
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
import { DEVELOPER_PROFILE, inferProjectMeta } from '../data/profile';
import type { ThemeMode } from '../hooks/useLocalStorage';
import type { CmsProject } from '../types/cms';
import type { GitHubPortfolioData } from '../types/github';

interface GitHubInsightsSectionProps {
  data: GitHubPortfolioData | null;
  cmsProjects?: CmsProject[];
  loading: boolean;
  theme?: ThemeMode;
}

const CHART_PALETTE = ['#0EA5E9', '#14B8A6', '#38BDF8', '#0284C7', '#2DD4BF', '#0369A1'];

function formatEventSummary(event: GitHubPortfolioData['events'][number]): string {
  const repoShort = event.repo?.name?.split('/')[1] || event.repo?.name || 'repository';
  switch (event.type) {
    case 'PushEvent': {
      const commits = event.payload?.size || 1;
      return `Pushed ${commits} commit${commits > 1 ? 's' : ''} to ${repoShort}`;
    }
    case 'CreateEvent':
      return `Created ${event.payload?.ref_type || 'branch'} in ${repoShort}`;
    case 'PublicEvent':
      return `Open-sourced ${repoShort}`;
    case 'PullRequestEvent':
      return `Updated pull request in ${repoShort}`;
    case 'IssuesEvent':
      return `Updated issue in ${repoShort}`;
    default:
      return `${event.type.replace(/Event$/, '')} on ${repoShort}`;
  }
}

export const GitHubInsightsSection: React.FC<GitHubInsightsSectionProps> = ({
  data,
  cmsProjects,
  loading,
  theme = 'light',
}) => {
  const repos = data?.repos ?? [];
  const events = data?.events ?? [];

  const languageData = useMemo(() => {
    if (!data?.languages?.length) return [];
    return data.languages.slice(0, 6).map((item, idx) => ({
      name: item.language,
      count: item.count,
      percentage: item.percentage,
      fill: CHART_PALETTE[idx % CHART_PALETTE.length],
    }));
  }, [data?.languages]);

  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    const overrideMap = new Map<string, CmsProject>();
    cmsProjects?.forEach((p) => {
      if (p.repoName) overrideMap.set(p.repoName.toLowerCase(), p);
    });

    for (const r of repos) {
      const override = overrideMap.get(r.name.toLowerCase());
      if (override && !override.visible) continue;
      const cat =
        override?.category ||
        inferProjectMeta(r.name, r.language || '', r.homepage || '').category;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name: name.replace(' Applications', ' Apps').replace(' Projects', ''),
        fullName: name,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [repos, cmsProjects]);

  const publicReposCount = data?.user?.public_repos ?? repos.length;
  const liveDemosCount = data?.liveDemoCount ?? 0;
  const languagesCount = data?.languages?.length ?? 0;

  return (
    <section
      id="github-insights"
      className="studio-band-alt relative overflow-hidden border-b border-slate-200/90 py-16 dark:border-sky-500/15 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-sky-400/12 blur-3xl dark:bg-[#0284C7]/14"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0369A1] dark:text-[#38BDF8]">
              04. Live Repository Telemetry
            </p>
            <h2 className="text-balance-heading mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-4xl">
              GitHub Analytics &amp; Insights
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              Real-time repository composition, programming language balance, and public engineering activity synced directly from GitHub.
            </p>
          </div>

          <a
            href={DEVELOPER_PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0C121E] dark:text-white dark:hover:border-[#38BDF8] dark:hover:text-[#7DD3FC] whitespace-nowrap"
          >
            <Github className="h-4 w-4" />
            <span>@{DEVELOPER_PROFILE.handle}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Clean Architectural Summary KPIs */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="studio-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Public Repositories</span>
              <FolderGit2 className="h-4 w-4 text-[#0EA5E9]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {loading && !data ? '—' : publicReposCount}
            </p>
          </div>

          <div className="studio-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Live Vercel Demos</span>
              <Globe className="h-4 w-4 text-[#14B8A6]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0284C7] dark:text-[#38BDF8]">
              {loading && !data ? '—' : liveDemosCount}
            </p>
          </div>

          <div className="studio-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Detected Languages</span>
              <Layers className="h-4 w-4 text-[#0EA5E9]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {loading && !data ? '—' : languagesCount}
            </p>
          </div>

          <div className="studio-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Recent Public Events</span>
              <Activity className="h-4 w-4 text-[#14B8A6]" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {loading && !data ? '—' : events.length}
            </p>
          </div>
        </div>

        {/* Recharts Visualizations Row */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Language Breakdown Donut */}
          <div className="studio-card rounded-2xl p-6 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Repository Language Breakdown
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Distribution of classified public GitHub repositories
            </p>

            {languageData.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={languageData}
                        dataKey="count"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={78}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {languageData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: theme === 'dark' ? '#0C121E' : '#FFFFFF',
                          border: '1px solid rgba(14,165,233,0.3)',
                          borderRadius: '10px',
                          color: theme === 'dark' ? '#fff' : '#0F172A',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5">
                  {languageData.map((lang) => (
                    <div
                      key={lang.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-[#0F172A] dark:text-slate-200">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: lang.fill }}
                        />
                        {lang.name}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {lang.count} ({lang.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-52 items-center justify-center font-mono text-xs text-slate-500">
                {loading ? 'Syncing GitHub languages...' : 'No classified language records yet.'}
              </div>
            )}
          </div>

          {/* Project Categories Breakdown BarChart */}
          <div className="studio-card rounded-2xl p-6 lg:col-span-7">
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Repositories by Engineering Track
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Count of live projects grouped across AI, Python, Data, Full-Stack, Web, and Experimental work
            </p>

            {categoryData.length > 0 ? (
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,165,233,0.14)" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: theme === 'dark' ? '#94a3b8' : '#475569' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: theme === 'dark' ? '#94a3b8' : '#475569' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? '#0C121E' : '#FFFFFF',
                        border: '1px solid rgba(14,165,233,0.3)',
                        borderRadius: '10px',
                        color: theme === 'dark' ? '#fff' : '#0F172A',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Repositories" radius={[6, 6, 0, 0]}>
                      {categoryData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-56 items-center justify-center font-mono text-xs text-slate-500">
                {loading ? 'Classifying repositories...' : 'Repository classification will appear after sync.'}
              </div>
            )}
          </div>
        </div>

        {/* Recent Public Activity Timeline */}
        <div className="studio-card mt-6 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Recent GitHub Activity Feed
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Latest public pushes and repository milestones from GitHub API
              </p>
            </div>
          </div>

          {events.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {events.slice(0, 6).map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-sky-500/15 dark:bg-[#0B111C]"
                >
                  <GitCommit className="mt-0.5 h-4 w-4 shrink-0 text-[#0EA5E9]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                      {formatEventSummary(evt)}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {new Date(evt.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              GitHub public events only retain recent windows—explore full commit logs across all {publicReposCount} repositories on{' '}
              <a
                href={DEVELOPER_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#0369A1] underline underline-offset-2 dark:text-[#7DD3FC]"
              >
                github.com/{DEVELOPER_PROFILE.handle}
              </a>
              .
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
