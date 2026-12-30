import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useLocalStorage';
import { loginAdmin, setupInitialAdmin } from '../../services/api';
import type { AdminUser } from '../../types/admin';

interface AdminGateProps {
  hasAdmins: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (payload: {
    user: AdminUser;
    inactivityTimeoutMinutes: number;
  }) => void;
  onBackToPortfolio: () => void;
}

export const AdminGate: React.FC<AdminGateProps> = ({
  hasAdmins,
  theme,
  onToggleTheme,
  onAuthenticated,
  onBackToPortfolio,
}) => {
  const [name, setName] = useState('Mahnoor Khan');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordChecks = useMemo(
    () => [
      { label: 'At least 10 characters', ok: password.length >= 10 },
      { label: 'Uppercase letter (A–Z)', ok: /[A-Z]/.test(password) },
      { label: 'Lowercase letter (a–z)', ok: /[a-z]/.test(password) },
      { label: 'Number (0–9)', ok: /[0-9]/.test(password) },
      { label: 'Special character (!@#$...)', ok: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const allChecksPass = passwordChecks.every((c) => c.ok);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasAdmins) {
      if (!allChecksPass) {
        setError('Please meet all password strength requirements before continuing.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = hasAdmins
        ? await loginAdmin({ email: email.trim(), password })
        : await setupInitialAdmin({
            name: name.trim(),
            email: email.trim(),
            password,
          });
      onAuthenticated({
        user: result.user,
        inactivityTimeoutMinutes: result.inactivityTimeoutMinutes,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please verify your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors dark:bg-[#06090F] dark:text-[#F8FAFC]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8">
        {/* Minimal Top Header */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#152033]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Portfolio</span>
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

        {/* Center Auth Card */}
        <div className="mx-auto my-8 w-full max-w-md">
          <div className="studio-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-[#0284C7] dark:bg-sky-950/60 dark:text-[#38BDF8]">
                {hasAdmins ? (
                  <Lock className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
                  {hasAdmins ? 'Protected Console' : 'First-Run Setup'}
                </p>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {hasAdmins ? 'Admin Sign In' : 'Create Super Admin'}
                </h1>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {hasAdmins
                ? 'Sign in with your administrator email and password to access analytics, CMS controls, and contact messages.'
                : 'No administrator account exists yet. Create your initial Super Admin account to lock and manage the portfolio console.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!hasAdmins && (
                <div>
                  <label
                    htmlFor="admin-setup-name"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Full Name
                  </label>
                  <input
                    id="admin-setup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Mahnoor Khan"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yourdomain.com"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={hasAdmins ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter strong password"
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pr-11 pl-3.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-[#F8FAFC]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {!hasAdmins && (
                <>
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="admin-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-[#0F172A] focus:border-[#0284C7] focus:bg-white focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-sky-500/20 dark:bg-[#0F1726]">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Password Strength Checklist
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {passwordChecks.map((check) => (
                        <li
                          key={check.label}
                          className={`flex items-center gap-2 text-xs ${
                            check.ok
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{check.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2.5 text-sm font-medium text-white shadow-md transition-colors hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:text-white dark:hover:bg-[#0284C7]"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Verifying...'
                    : hasAdmins
                    ? 'Sign In to Admin Panel'
                    : 'Complete Initial Setup'}
                </span>
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Sessions are protected with server-side scrypt hashing, CSRF verification, and inactivity timeout.
        </p>
      </div>
    </div>
  );
};
