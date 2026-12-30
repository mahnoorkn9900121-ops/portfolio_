import React from 'react';
import { ArrowLeft, Search } from 'lucide-react';

interface NotFoundPageProps {
  onGoHome: () => void;
  onOpenCommandMenu?: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  onGoHome,
  onOpenCommandMenu,
}) => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-5 py-20 text-center text-[#0F172A] dark:bg-[#06090F] dark:text-[#F8FAFC]">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#0284C7] dark:text-[#38BDF8]">
        404 · Route Not Found
      </p>
      <h1 className="mt-4 font-display text-5xl font-bold tracking-tight sm:text-6xl">
        Page outside scope
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        The requested URL does not exist in Mahnoor’s portfolio. Return to the main
        showcase or jump directly using the command menu.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Portfolio
        </button>
        {onOpenCommandMenu && (
          <button
            type="button"
            onClick={onOpenCommandMenu}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-[#0EA5E9]/40 hover:text-[#0284C7] dark:border-white/15 dark:text-slate-200 dark:hover:text-[#38BDF8]"
          >
            <Search className="h-4 w-4" />
            Open Search (Cmd+K)
          </button>
        )}
      </div>
    </main>
  );
};
