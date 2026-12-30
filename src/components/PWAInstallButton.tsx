import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Install Portfolio App"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0EA5E9]/40 hover:text-[#0284C7] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-[#38BDF8]/40 dark:hover:text-[#38BDF8]"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden xl:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Install on iOS"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#0EA5E9]/40 hover:text-[#0284C7] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs dark:bg-black/75">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-[#0F172A] shadow-2xl dark:border-white/10 dark:bg-[#0C121E] dark:text-white">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold">Install Portfolio App</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#0284C7] py-2.5 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
