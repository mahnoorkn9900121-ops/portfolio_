import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  changeAdminPassword,
  createAdminUser,
  deleteAdminUser,
  fetchAdminSettings,
  fetchAdminUsers,
  fetchLoginAudit,
  restorePortfolioBackup,
  saveAdminSettings,
  updateAdminOwnProfile,
  updateAdminUser,
} from '../../services/api';
import type {
  AdminRole,
  AdminUser,
  LoginAuditEntry,
  SiteAdminSettings,
} from '../../types/admin';
import { downloadPortfolioPdfReport } from './pdfReport';

interface AdminSettingsAndSecurityProps {
  currentUser: AdminUser;
  from: string;
  to: string;
  granularity: 'daily' | 'weekly' | 'monthly' | 'yearly';
  onUserUpdated: (user: AdminUser) => void;
  onSettingsUpdated: (settings: SiteAdminSettings) => void;
  onDataRestored: () => void;
}

export const AdminSettingsAndSecurity: React.FC<AdminSettingsAndSecurityProps> = ({
  currentUser,
  from,
  to,
  granularity,
  onUserUpdated,
  onSettingsUpdated,
  onDataRestored,
}) => {
  const [profileName, setProfileName] = useState(currentUser.name);
  const [profileEmail, setProfileEmail] = useState(currentUser.email);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [settings, setSettings] = useState<SiteAdminSettings | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [auditEntries, setAuditEntries] = useState<LoginAuditEntry[]>([]);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'editor' as AdminRole,
    password: '',
  });

  const [exportingPdf, setExportingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin';
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const notify = (msg: string) => {
    setError(null);
    setFeedback(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 4000);
  };

  const loadSecurityData = useCallback(async () => {
    try {
      const { settings: s } = await fetchAdminSettings();
      setSettings(s);
      if (isSuperAdmin) {
        const [{ users: uList }, { entries }] = await Promise.all([
          fetchAdminUsers(),
          fetchLoginAudit(80),
        ]);
        setUsers(uList);
        setAuditEntries(entries);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings.');
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    void loadSecurityData();
  }, [loadSecurityData]);

  const handleUpdateOwnProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const { user } = await updateAdminOwnProfile({
        name: profileName.trim(),
        email: profileEmail.trim(),
      });
      onUserUpdated(user);
      notify('Admin account profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update admin profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await changeAdminPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated and other active sessions revoked.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setError(null);
    try {
      const { settings: updated } = await saveAdminSettings(settings);
      setSettings(updated);
      onSettingsUpdated(updated);
      notify('Privacy, retention & notification settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings.');
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createAdminUser(newUser);
      setNewUser({ name: '', email: '', role: 'editor', password: '' });
      await loadSecurityData();
      notify('New admin team member created.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create admin user.');
    }
  };

  const handleRestoreFile = async (file: File) => {
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await restorePortfolioBackup(parsed);
      await loadSecurityData();
      onDataRestored();
      notify('Portfolio JSON backup restored cleanly.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON backup file.');
    }
  };

  const exportUrl = (format: 'csv' | 'xlsx') =>
    `/api/admin/reports/export?format=${format}&from=${encodeURIComponent(
      from
    )}&to=${encodeURIComponent(to)}&granularity=${encodeURIComponent(granularity)}`;

  const handlePdfExport = async () => {
    setExportingPdf(true);
    setError(null);
    try {
      await downloadPortfolioPdfReport({ from, to, granularity });
      notify('PDF analytics report downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PDF report.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Check className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {/* Exports & Backup Card */}
      <div className="studio-card rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Reports Export &amp; Portfolio Backup
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Export real analytics, traffic sources, country breakdowns, project performance, and message summaries for {from} to {to}.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={exportUrl('csv')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>

          <a
            href={exportUrl('xlsx')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Export Excel (.xlsx)</span>
          </a>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={() => void handlePdfExport()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{exportingPdf ? 'Generating PDF...' : 'Download PDF Report'}</span>
          </button>

          {isSuperAdmin && (
            <>
              <a
                href="/api/admin/backup"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON Backup</span>
              </a>

              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]">
                <Upload className="h-3.5 w-3.5" />
                <span>Restore JSON</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleRestoreFile(f);
                  }}
                />
              </label>
            </>
          )}
        </div>
      </div>

      {/* Admin Profile & Password Security */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleUpdateOwnProfile} className="studio-card space-y-4 rounded-2xl p-6">
          <h3 className="font-display text-base font-bold">My Admin Profile</h3>
          <div>
            <label className="block text-xs font-semibold">Full Name</label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Email Address</label>
            <input
              type="email"
              required
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
          >
            Update Profile
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="studio-card space-y-4 rounded-2xl p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <KeyRound className="h-4 w-4 text-[#0369A1] dark:text-[#7DD3FC]" />
            <span>Change Password</span>
          </h3>
          <div>
            <label className="block text-xs font-semibold">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">
              New Strong Password (10+ chars, upper/lower/digit/symbol)
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
          >
            Rotate Password
          </button>
        </form>
      </div>

      {/* Analytics Privacy & Retention Preferences (Super Admin editable) */}
      {settings && (
        <form onSubmit={handleSaveSettings} className="studio-card space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold">
                Analytics, Consent &amp; Security Preferences
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure anonymous visitor tracking, privacy disclosure, automatic data retention, and session timeout.
              </p>
            </div>
            {!isSuperAdmin && (
              <span className="text-xs font-medium text-[#0369A1] dark:text-[#7DD3FC]">
                Read-only (Editor)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0B1220]">
              <span>Enable Analytics</span>
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settings.analyticsEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, analyticsEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#0284C7]"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0B1220]">
              <span>Require Visitor Consent</span>
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settings.consentRequired}
                onChange={(e) =>
                  setSettings({ ...settings, consentRequired: e.target.checked })
                }
                className="h-4 w-4 accent-[#0284C7]"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0B1220]">
              <span>Honor Do-Not-Track (DNT)</span>
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settings.respectDnt}
                onChange={(e) =>
                  setSettings({ ...settings, respectDnt: e.target.checked })
                }
                className="h-4 w-4 accent-[#0284C7]"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0B1220]">
              <span>Inbox Alert Badge</span>
              <input
                type="checkbox"
                disabled={!isSuperAdmin}
                checked={settings.emailNotificationsEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    emailNotificationsEnabled: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#0284C7]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold">
                Data Retention Period (Days)
              </label>
              <input
                type="number"
                min={7}
                max={3650}
                disabled={!isSuperAdmin}
                value={settings.dataRetentionDays}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    dataRetentionDays: Number(e.target.value) || 180,
                  })
                }
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">
                Admin Inactivity Auto-Logout (Min)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                disabled={!isSuperAdmin}
                value={settings.inactivityTimeoutMinutes}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    inactivityTimeoutMinutes: Number(e.target.value) || 30,
                  })
                }
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Site Name</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={settings.siteName}
                onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold">
              Privacy &amp; Consent Notice Copy
            </label>
            <textarea
              rows={2}
              disabled={!isSuperAdmin}
              value={settings.consentBannerText}
              onChange={(e) =>
                setSettings({ ...settings, consentBannerText: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>

          {isSuperAdmin && (
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0284C7] px-5 py-2 text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
              >
                Save Settings
              </button>
            </div>
          )}
        </form>
      )}

      {/* Super Admin RBAC Team & Security Audit Log */}
      {isSuperAdmin && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="studio-card space-y-4 rounded-2xl p-6 lg:col-span-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <UserPlus className="h-4 w-4 text-[#0369A1] dark:text-[#7DD3FC]" />
              <span>Admin Roles &amp; Team Access</span>
            </h3>

            <form onSubmit={handleCreateAdmin} className="space-y-3 border-b border-slate-200 pb-4 dark:border-sky-500/15">
              <input
                type="text"
                required
                placeholder="Admin Name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({ ...newUser, role: e.target.value as AdminRole })
                  }
                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                >
                  <option value="editor">Editor</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                <input
                  type="password"
                  required
                  placeholder="Strong password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Team Account</span>
              </button>
            </form>

            <ul className="divide-y divide-slate-200 text-xs dark:divide-sky-500/15">
              {users.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{u.name}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {u.email} · {u.role}
                    </p>
                  </div>
                  {u.id !== currentUser.id && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await updateAdminUser(u.id, { active: !u.active });
                            await loadSecurityData();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : 'Failed to update admin user status.'
                            );
                          }
                        }}
                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-100 dark:border-sky-500/20 dark:hover:bg-sky-500/10"
                      >
                        {u.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await deleteAdminUser(u.id);
                            await loadSecurityData();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : 'Failed to delete admin user.'
                            );
                          }
                        }}
                        aria-label={`Delete ${u.email}`}
                        className="rounded-md border border-red-200 p-1 text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="studio-card rounded-2xl p-6 lg:col-span-7">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <ShieldAlert className="h-4 w-4 text-[#0369A1] dark:text-[#7DD3FC]" />
              <span>Login Activity &amp; Failed Attempt Monitoring</span>
            </h3>
            <div className="mt-4 max-h-80 overflow-x-auto overflow-y-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-sky-500/15 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">Time</th>
                    <th className="py-2 pr-3 font-medium">Email</th>
                    <th className="py-2 pr-3 font-medium">Outcome</th>
                    <th className="py-2 pr-3 font-medium">Detail</th>
                    <th className="py-2 font-medium">Region</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-sky-500/15">
                  {auditEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2 pr-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-3 font-medium">{entry.email}</td>
                      <td className="py-2 pr-3">
                        <span
                          className={`font-semibold ${
                            entry.success
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {entry.success ? 'Success' : 'Failed'}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">
                        {entry.reason || '-'}
                      </td>
                      <td className="py-2 text-slate-500 dark:text-slate-400">{entry.country}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
