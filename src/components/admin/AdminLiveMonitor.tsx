import React from 'react';
import { Activity, Globe2, MonitorSmartphone } from 'lucide-react';
import type { LiveVisitorEntry } from '../../types/admin';

interface AdminLiveMonitorProps {
  visitors: LiveVisitorEntry[];
  connected: boolean;
}

export const AdminLiveMonitor: React.FC<AdminLiveMonitorProps> = ({
  visitors,
  connected,
}) => {
  return (
    <div className="space-y-6">
      <div className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-[#0284C7] dark:bg-sky-950/60 dark:text-[#38BDF8]">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Real-Time Active Visitors
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Streamed live via Server-Sent Events (active heartbeat within last 45s)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">Stream State</p>
            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {connected ? 'Connected (SSE)' : 'Reconnecting...'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-100 px-4 py-2 text-center dark:bg-[#0F1726]">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Online Now</p>
            <p className="font-display text-2xl font-bold tabular-nums text-[#0284C7] dark:text-[#38BDF8]">
              {visitors.length}
            </p>
          </div>
        </div>
      </div>

      <div className="studio-card rounded-2xl p-6">
        {visitors.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
                  <th className="py-3 pr-4 font-medium">Anonymous Session</th>
                  <th className="py-3 pr-4 font-medium">Current Section / Page</th>
                  <th className="py-3 pr-4 font-medium">Approximate Location</th>
                  <th className="py-3 pr-4 font-medium">Device &amp; Browser</th>
                  <th className="py-3 pr-4 font-medium">Session Start</th>
                  <th className="py-3 pr-4 font-medium">Last Activity</th>
                  <th className="py-3 text-right font-medium">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-sky-500/15">
                {visitors.map((v) => (
                  <tr key={v.sessionId} className="hover:bg-slate-50/80 dark:hover:bg-[#0F1726]/70">
                    <td className="py-3 pr-4 font-mono text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {v.sessionId.slice(0, 10)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-semibold text-[#0369A1] dark:text-[#7DD3FC]">
                        {v.currentSection}
                      </span>
                      <span className="ml-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {v.currentPage}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#0F172A] dark:text-[#F8FAFC]">
                      <span className="inline-flex items-center gap-1.5">
                        <Globe2 className="h-3.5 w-3.5 text-slate-500" />
                        <span>
                          {v.city !== 'Unknown' ? `${v.city}, ` : ''}
                          {v.country}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MonitorSmartphone className="h-3.5 w-3.5 text-slate-500" />
                        <span>
                          {v.deviceType} · {v.browser} · {v.os}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(v.startedAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                      {new Date(v.lastActivityAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                      {v.pageCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center">
            <p className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              No active public visitors right now
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Real visitors currently browsing the public portfolio appear here automatically in real time (zero simulated traffic).
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
