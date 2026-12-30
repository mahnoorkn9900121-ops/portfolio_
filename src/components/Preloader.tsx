import React, { useCallback, useEffect, useState } from 'react';
import { DEVELOPER_PROFILE } from '../data/profile';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import { playClickSound } from '../utils/soundEffects';

export const Preloader: React.FC = () => {
  const { reducedMotion } = useMotionCapabilities();
  const [count, setCount] = useState(0);
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (window.sessionStorage.getItem('mr_portfolio_preloader_seen')) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });

  const dismiss = useCallback(() => {
    setClosing(true);
    try {
      window.sessionStorage.setItem('mr_portfolio_preloader_seen', '1');
    } catch {
      // Ignore storage restriction
    }
    window.setTimeout(() => {
      setVisible(false);
    }, 200);
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      dismiss();
      return;
    }

    const durationMs = 600;
    const startTime = performance.now();
    let timerId = 0;
    let dismissTimerId = 0;

    const tick = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * 100));

      if (progress < 1) {
        timerId = window.setTimeout(tick, 75);
      } else {
        dismissTimerId = window.setTimeout(() => {
          dismiss();
        }, 160);
      }
    };

    tick();
    return () => {
      window.clearTimeout(timerId);
      window.clearTimeout(dismissTimerId);
    };
  }, [visible, reducedMotion, dismiss]);

  if (!visible) return null;

  return (
    <aside
      aria-label="Portfolio initialization status"
      className={`fixed bottom-5 left-5 z-[80] w-[min(22rem,calc(100vw-2.5rem))] rounded-2xl border border-slate-200/95 bg-white/95 p-4 text-[#0F172A] shadow-xl backdrop-blur-md transition-all duration-200 dark:border-sky-500/25 dark:bg-[#0B111C]/95 dark:text-[#F8FAFC] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] ${
        closing ? 'translate-y-3 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <svg
            viewBox="0 0 88 88"
            className="h-10 w-10 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="4"
              width="80"
              height="80"
              rx="22"
              stroke="#0EA5E9"
              strokeOpacity="0.45"
              strokeWidth="2.5"
            />
            <path
              d="M22 60V28H30L42 48L54 28H62V60H54V41L45 56H39L30 41V60H22Z"
              className="animate-preloader-stroke stroke-[#0F172A] dark:stroke-[#F8FAFC]"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="67" cy="30" r="4.5" fill="#0EA5E9" />
          </svg>

          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-tight text-[#0F172A] dark:text-white">
              {DEVELOPER_PROFILE.displayName}
            </p>
            <p className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#0369A1] dark:text-[#38BDF8]">
              Python · AI Developer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-xs font-semibold tabular-nums text-[#0369A1] dark:text-[#38BDF8]">
            {String(count).padStart(2, '0')}%
          </span>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              dismiss();
            }}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-700 transition-colors hover:border-[#0284C7] hover:text-[#0F172A] dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-[#38BDF8]/50 dark:hover:text-white"
          >
            Skip
          </button>
        </div>
      </div>

      <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div
          style={{ width: `${count}%` }}
          className="h-full bg-gradient-to-r from-[#0369A1] via-[#0EA5E9] to-[#2DD4BF] transition-[width] duration-75"
        />
      </div>
    </aside>
  );
};
