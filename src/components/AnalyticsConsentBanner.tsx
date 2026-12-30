import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface AnalyticsConsentBannerProps {
  text: string;
  onAccept: () => void;
  onDecline: () => void;
}

export const AnalyticsConsentBanner: React.FC<AnalyticsConsentBannerProps> = ({
  text,
  onAccept,
  onDecline,
}) => {
  return (
    <aside
      aria-label="Privacy and Analytics Consent"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md dark:border-sky-500/20 dark:bg-[#0C121E]/95 dark:shadow-[0_20px_50px_rgba(0,0,0,0.75)] sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-[#0284C7] dark:border-sky-500/25 dark:bg-sky-500/12 dark:text-[#7DD3FC]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-white">
              Anonymous Visitor Analytics
            </p>
            <p className="mt-1">{text}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={onDecline}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-sky-500/30 dark:hover:bg-white/[0.08] dark:hover:text-white whitespace-nowrap shrink-0"
          >
            <X className="h-3.5 w-3.5" />
            <span>Decline</span>
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex min-h-[38px] items-center rounded-lg bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7] whitespace-nowrap shrink-0"
          >
            Allow Analytics
          </button>
        </div>
      </div>
    </aside>
  );
};
