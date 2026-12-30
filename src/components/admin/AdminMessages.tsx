import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Mail,
  MailOpen,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deleteAdminMessage,
  fetchAdminMessages,
  updateAdminMessageStatus,
} from '../../services/api';
import type { ContactMessage, ContactMessageStatus } from '../../types/admin';

interface AdminMessagesProps {
  onCountsChanged: (unread: number) => void;
}

export const AdminMessages: React.FC<AdminMessagesProps> = ({ onCountsChanged }) => {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [counts, setCounts] = useState({ total: 0, unread: 0, read: 0, archived: 0 });
  const [statusFilter, setStatusFilter] = useState<'all' | ContactMessageStatus>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminMessages({
        status: statusFilter,
        search: debouncedSearch,
      });
      setMessages(res.messages);
      setCounts(res.counts);
      onCountsChanged(res.counts.unread);
      const currentSelected = selectedIdRef.current;
      if (res.messages.length > 0 && !res.messages.some((m) => m.id === currentSelected)) {
        setSelectedId(res.messages[0].id);
      } else if (res.messages.length === 0) {
        setSelectedId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load contact messages.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, onCountsChanged]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  const handleStatusChange = async (id: string, nextStatus: ContactMessageStatus) => {
    setError(null);
    try {
      await updateAdminMessageStatus(id, nextStatus);
      await loadMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update message status.');
    }
  };

  const handleSelectMessage = async (msg: ContactMessage) => {
    setSelectedId(msg.id);
    if (msg.status === 'unread') {
      setError(null);
      try {
        await updateAdminMessageStatus(msg.id, 'read');
        await loadMessages();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to mark message as read.');
      }
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteAdminMessage(id);
      await loadMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete message.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {/* Toolbar */}
      <div className="studio-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `All (${counts.total})`],
              ['unread', `Unread (${counts.unread})`],
              ['read', `Read (${counts.read})`],
              ['archived', `Archived (${counts.archived})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === id
                  ? 'bg-[#0284C7] text-white dark:bg-[#0EA5E9] dark:text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#0F1726] dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sender, email, subject..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-[#0F172A] focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] dark:text-[#F8FAFC]"
          />
        </div>
      </div>

      {/* Split Inbox View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="studio-card overflow-hidden rounded-2xl lg:col-span-5">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
            Private Inquiries ({messages.length})
          </div>

          <div className="max-h-[540px] divide-y divide-slate-200 overflow-y-auto dark:divide-sky-500/15">
            {loading && messages.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">Loading messages...</p>
            ) : messages.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                No contact messages matching the current filter.
              </p>
            ) : (
              messages.map((msg) => {
                const active = msg.id === selectedId;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => void handleSelectMessage(msg)}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-[#0F1726]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-sm ${
                          msg.status === 'unread'
                            ? 'font-bold text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'font-medium text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {msg.name}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-slate-500">
                        {new Date(msg.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC]">
                      {msg.subject}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      {msg.message}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="studio-card rounded-2xl p-6 lg:col-span-7">
          {selectedMessage ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-sky-500/20">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
                    Status: {selectedMessage.status}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {selectedMessage.subject}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    From <strong>{selectedMessage.name}</strong> ({selectedMessage.email}) ·{' '}
                    <span className="font-mono tabular-nums">
                      {new Date(selectedMessage.createdAt).toLocaleString()}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedMessage.status !== 'unread' ? (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(selectedMessage.id, 'unread')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0F1726]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Mark Unread</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(selectedMessage.id, 'read')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0F1726]"
                    >
                      <MailOpen className="h-3.5 w-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void handleStatusChange(
                        selectedMessage.id,
                        selectedMessage.status === 'archived' ? 'read' : 'archived'
                      )
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium dark:border-sky-500/20 dark:bg-[#0F1726]"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>
                      {selectedMessage.status === 'archived' ? 'Unarchive' : 'Archive'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(selectedMessage.id)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="min-h-[180px] whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-[#0F172A] dark:bg-[#080D16] dark:text-slate-200">
                {selectedMessage.message}
              </div>

              <div className="flex justify-end">
                <a
                  href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                    `Re: ${selectedMessage.subject}`
                  )}`}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Reply via Email</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[260px] items-center justify-center text-xs text-slate-500">
              Select a contact inquiry on the left to read its full message.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
