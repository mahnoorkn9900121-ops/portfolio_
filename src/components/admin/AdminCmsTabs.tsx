import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  Check,
  Copy,
  Edit3,
  Image as ImageIcon,
  Plus,
  Save,
  Send,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createAdminBlogPost,
  createAdminCertificate,
  createAdminChatbotKnowledge,
  deleteAdminBlogPost,
  deleteAdminCertificate,
  deleteAdminChatbotKnowledge,
  deleteAdminMedia,
  fetchAdminMedia,
  testAdminChatbotPrompt,
  updateAdminBlogPost,
  updateAdminCertificate,
  updateAdminChatbotKnowledge,
  updateAdminMedia,
  uploadAdminImage,
} from '../../services/api';
import type { MediaAsset } from '../../types/admin';
import type {
  CmsBlogPost,
  CmsCertificate,
  CmsChatbotKnowledge,
} from '../../types/cms';

/* ------------------------------------------------------------------ */
/* Certificates CRUD Tab                                              */
/* ------------------------------------------------------------------ */

interface CertificatesTabProps {
  certificates: CmsCertificate[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
  onCmsChanged: () => void;
  uploadImage: (
    file: File,
    onUrl: (url: string) => void,
    meta?: { category?: string; altText?: string }
  ) => Promise<void>;
}

export const CertificatesTab: React.FC<CertificatesTabProps> = ({
  certificates,
  onReload,
  onToast,
  onError,
  onCmsChanged,
  uploadImage,
}) => {
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    issuer: '',
    date: '',
    credentialId: '',
    verifyUrl: '',
    imageUrl: '',
    category: 'AI & Python',
    description: '',
    featured: false,
    sortOrder: certificates.length,
  });

  const reset = () => {
    setEditingId(null);
    setForm({
      title: '',
      issuer: '',
      date: '',
      credentialId: '',
      verifyUrl: '',
      imageUrl: '',
      category: 'AI & Python',
      description: '',
      featured: false,
      sortOrder: certificates.length,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await updateAdminCertificate(editingId, form);
        onToast('Certificate updated.');
      } else {
        await createAdminCertificate(form);
        onToast('Certificate added.');
      }
      reset();
      await onReload();
      onCmsChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save certificate.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAdminCertificate(id);
      onToast('Certificate deleted.');
      await onReload();
      onCmsChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete certificate.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="studio-card space-y-4 rounded-2xl p-6 lg:col-span-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <Award className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>{editingId ? 'Edit Certificate' : 'Add Certificate / Credential'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="text-xs font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold">Certificate Title *</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Python for Data Science & AI"
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold">Issuer *</label>
            <input
              type="text"
              required
              value={form.issuer}
              onChange={(e) => setForm({ ...form, issuer: e.target.value })}
              placeholder="Coursera / DeepLearning.AI"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Issued Date</label>
            <input
              type="text"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              placeholder="2026"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            >
              <option value="AI & Python">AI &amp; Python</option>
              <option value="Data Science">Data Science</option>
              <option value="Full-Stack Web">Full-Stack Web</option>
              <option value="Security & Cloud">Security &amp; Cloud</option>
              <option value="Achievement">Achievement</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold">Credential ID</label>
            <input
              type="text"
              value={form.credentialId}
              onChange={(e) => setForm({ ...form, credentialId: e.target.value })}
              placeholder="CERT-2026-..."
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold">Verification URL</label>
          <input
            type="url"
            value={form.verifyUrl}
            onChange={(e) => setForm({ ...form, verifyUrl: e.target.value })}
            placeholder="https://..."
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[180px] flex-1">
            <label className="block text-xs font-semibold">Certificate Image / Badge URL</label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="/uploads/..."
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:hover:bg-[#162235]">
            <Upload className="h-3.5 w-3.5" />
            <span>Upload</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  void uploadImage(
                    f,
                    (url) => setForm((prev) => ({ ...prev, imageUrl: url })),
                    { category: 'certificates', altText: form.title || f.name }
                  );
                }
              }}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold">Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            className="h-4 w-4 accent-[#0284C7]"
          />
          <span>Featured Credential</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
        >
          <Plus className="h-4 w-4" />
          <span>{editingId ? 'Update Certificate' : 'Add Certificate'}</span>
        </button>
      </form>

      <div className="studio-card rounded-2xl p-6 lg:col-span-7">
        <h3 className="font-display text-base font-bold">
          Verified Certificates ({certificates.length})
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Only real verified certificates you add here will appear on the public portfolio. Empty lists display an honest placeholder.
        </p>

        {certificates.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
            No certificates added yet. Use the form on the left to publish earned credentials.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 dark:divide-sky-500/15">
            {certificates.map((cert) => (
              <div key={cert.id} className="flex items-start justify-between gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {cert.title}
                    </span>
                    <span className="font-mono text-[11px] text-[#0369A1] dark:text-[#7DD3FC]">
                      {cert.category}
                    </span>
                    {cert.featured && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                        <Star className="h-3 w-3 fill-current" /> Featured
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {cert.issuer}
                    {cert.date ? ` · ${cert.date}` : ''}
                    {cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Edit ${cert.title}`}
                    onClick={() => {
                      setEditingId(cert.id);
                      setForm({
                        title: cert.title,
                        issuer: cert.issuer,
                        date: cert.date,
                        credentialId: cert.credentialId,
                        verifyUrl: cert.verifyUrl,
                        imageUrl: cert.imageUrl,
                        category: cert.category,
                        description: cert.description,
                        featured: cert.featured,
                        sortOrder: cert.sortOrder,
                      });
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${cert.title}`}
                    onClick={() => void handleDelete(cert.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Blog / Technical Notes CRUD Tab                                    */
/* ------------------------------------------------------------------ */

interface BlogTabProps {
  posts: CmsBlogPost[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
  onCmsChanged: () => void;
}

export const BlogTab: React.FC<BlogTabProps> = ({
  posts,
  onReload,
  onToast,
  onError,
  onCmsChanged,
}) => {
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    category: 'Python & AI',
    readingTimeMinutes: 4,
    excerpt: '',
    content: '',
    tagsText: '',
    codeSnippet: '',
    codeLanguage: 'python',
    coverImage: '',
    published: true,
    featured: false,
  });

  const reset = () => {
    setEditingId(null);
    setForm({
      title: '',
      category: 'Python & AI',
      readingTimeMinutes: 4,
      excerpt: '',
      content: '',
      tagsText: '',
      codeSnippet: '',
      codeLanguage: 'python',
      coverImage: '',
      published: true,
      featured: false,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: form.title,
      category: form.category,
      readingTimeMinutes: Number(form.readingTimeMinutes) || 4,
      excerpt: form.excerpt,
      content: form.content,
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      codeSnippet: form.codeSnippet,
      codeLanguage: form.codeLanguage,
      coverImage: form.coverImage,
      published: form.published,
      featured: form.featured,
    };

    try {
      if (editingId) {
        await updateAdminBlogPost(editingId, payload);
        onToast('Article updated.');
      } else {
        await createAdminBlogPost(payload);
        onToast('Article published.');
      }
      reset();
      await onReload();
      onCmsChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAdminBlogPost(id);
      onToast('Article deleted.');
      await onReload();
      onCmsChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete article.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="studio-card space-y-4 rounded-2xl p-6 lg:col-span-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <BookOpen className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>{editingId ? 'Edit Engineering Note' : 'Publish Technical Note'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="text-xs font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold">Article Title *</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Designing Type-Safe Python & Next.js AI Pipelines"
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold">Category</label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Python & AI"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Reading Time (mins)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={form.readingTimeMinutes}
              onChange={(e) =>
                setForm({ ...form, readingTimeMinutes: Number(e.target.value) || 4 })
              }
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold">Short Excerpt</label>
          <textarea
            rows={2}
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold">Article Content *</label>
          <textarea
            rows={5}
            required
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Write paragraphs separated by blank lines..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Tags (comma-separated)</label>
            <input
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="Python, Pandas, RAG"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Code Snippet Language</label>
            <select
              value={form.codeLanguage}
              onChange={(e) => setForm({ ...form, codeLanguage: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            >
              <option value="python">python</option>
              <option value="typescript">typescript</option>
              <option value="bash">bash</option>
              <option value="sql">sql</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold">Code Snippet (optional)</label>
          <textarea
            rows={4}
            value={form.codeSnippet}
            onChange={(e) => setForm({ ...form, codeSnippet: e.target.value })}
            placeholder="import pandas as pd..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="h-4 w-4 accent-[#0284C7]"
            />
            <span>Published</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="h-4 w-4 accent-[#0284C7]"
            />
            <span>Featured Note</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
        >
          <Save className="h-4 w-4" />
          <span>{editingId ? 'Update Article' : 'Publish Article'}</span>
        </button>
      </form>

      <div className="studio-card rounded-2xl p-6 lg:col-span-6">
        <h3 className="font-display text-base font-bold">
          Engineering Notes &amp; Articles ({posts.length})
        </h3>
        <div className="mt-4 divide-y divide-slate-200 dark:divide-sky-500/15">
          {posts.map((post) => (
            <div key={post.id} className="flex items-start justify-between gap-4 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {post.title}
                  </span>
                  <span className="font-mono text-[11px] text-[#0369A1] dark:text-[#7DD3FC]">
                    {post.category} · {post.readingTimeMinutes}m
                  </span>
                  {!post.published && (
                    <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                      Draft
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                  {post.excerpt}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Edit ${post.title}`}
                  onClick={() => {
                    setEditingId(post.id);
                    setForm({
                      title: post.title,
                      category: post.category,
                      readingTimeMinutes: post.readingTimeMinutes,
                      excerpt: post.excerpt,
                      content: post.content,
                      tagsText: post.tags.join(', '),
                      codeSnippet: post.codeSnippet,
                      codeLanguage: post.codeLanguage || 'python',
                      coverImage: post.coverImage,
                      published: post.published,
                      featured: post.featured,
                    });
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${post.title}`}
                  onClick={() => void handleDelete(post.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* AI Chatbot Knowledge & Live Tester Tab                             */
/* ------------------------------------------------------------------ */

interface ChatbotKnowledgeTabProps {
  entries: CmsChatbotKnowledge[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

export const ChatbotKnowledgeTab: React.FC<ChatbotKnowledgeTabProps> = ({
  entries,
  onReload,
  onToast,
  onError,
}) => {
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    topic: '',
    category: 'Developer Profile',
    content: '',
    tagsText: '',
    priority: 10,
    enabled: true,
  });

  const [testPrompt, setTestPrompt] = useState(
    'What Python and AI projects has Mahnoor built?'
  );
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    reply: string;
    groundedTopics: string[];
    cached: boolean;
  } | null>(null);

  const reset = () => {
    setEditingId(null);
    setForm({
      topic: '',
      category: 'Developer Profile',
      content: '',
      tagsText: '',
      priority: 10,
      enabled: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      topic: form.topic,
      category: form.category,
      content: form.content,
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      priority: Number(form.priority) || 10,
      enabled: form.enabled,
    };

    try {
      if (editingId) {
        await updateAdminChatbotKnowledge(editingId, payload);
        onToast('Knowledge entry updated.');
      } else {
        await createAdminChatbotKnowledge(payload);
        onToast('Knowledge entry added.');
      }
      reset();
      await onReload();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save knowledge entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPrompt.trim()) return;
    setTesting(true);
    try {
      const res = await testAdminChatbotPrompt(testPrompt.trim());
      setTestResult(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Chatbot test request failed.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="studio-card space-y-4 rounded-2xl p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <Bot className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>{editingId ? 'Edit RAG Knowledge' : 'Add Chatbot Knowledge'}</span>
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={reset}
                className="text-xs font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
              >
                Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold">Topic *</label>
            <input
              type="text"
              required
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="Python & Data Analysis Stack"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Priority (1-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || 10 })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold">Grounded Context *</label>
            <textarea
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Factual context injected into the AI assistant prompt..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold">Tags (comma-separated)</label>
            <input
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="python, pandas, numpy, ai"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              className="h-4 w-4 accent-[#0284C7]"
            />
            <span>Active in RAG Retrieval</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
          >
            <Save className="h-4 w-4" />
            <span>{editingId ? 'Update Entry' : 'Save Knowledge'}</span>
          </button>
        </form>

        <div className="space-y-6 lg:col-span-7">
          {/* Prompt Tester */}
          <form onSubmit={handleRunTest} className="studio-card space-y-3 rounded-2xl p-6">
            <h3 className="font-display text-base font-bold">
              Test Grounded AI Assistant
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verify retrieval topics and factual grounding against live projects, skills, and custom knowledge.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                className="h-10 min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
              <button
                type="submit"
                disabled={testing}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0284C7] px-4 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{testing ? 'Testing...' : 'Test Prompt'}</span>
              </button>
            </div>
            {testResult && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-sky-500/20 dark:bg-[#080D16]">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Topics: {testResult.groundedTopics.join(', ') || 'Portfolio Context'}</span>
                  <span>·</span>
                  <span>{testResult.cached ? 'Cached' : 'Fresh Gemini Generation'}</span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]">
                  {testResult.reply}
                </p>
              </div>
            )}
          </form>

          {/* Stored Entries */}
          <div className="studio-card rounded-2xl p-6">
            <h3 className="font-display text-base font-bold">
              Knowledge Base Entries ({entries.length})
            </h3>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-sky-500/15">
              {entries.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {item.topic}
                      </span>
                      <span className="font-mono text-[11px] text-[#0369A1] dark:text-[#7DD3FC]">
                        {item.category} · P{item.priority}
                      </span>
                      {!item.enabled && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-400">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {item.content}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Edit ${item.topic}`}
                      onClick={() => {
                        setEditingId(item.id);
                        setForm({
                          topic: item.topic,
                          category: item.category,
                          content: item.content,
                          tagsText: item.tags.join(', '),
                          priority: item.priority,
                          enabled: item.enabled,
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.topic}`}
                      onClick={async () => {
                        try {
                          await deleteAdminChatbotKnowledge(item.id);
                          onToast('Knowledge entry deleted.');
                          await onReload();
                        } catch (err) {
                          onError(
                            err instanceof Error
                              ? err.message
                              : 'Failed to delete knowledge entry.'
                          );
                        }
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Media Library Tab                                                  */
/* ------------------------------------------------------------------ */

interface MediaLibraryTabProps {
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

export const MediaLibraryTab: React.FC<MediaLibraryTabProps> = ({
  onToast,
  onError,
}) => {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadCategory, setUploadCategory] = useState('projects');
  const [uploadAltText, setUploadAltText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadMedia = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminMedia();
      setAssets(res.assets);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load media assets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMedia();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpload = (file: File) => {
    if (file.size > 2.2 * 1024 * 1024) {
      onError('Image must be smaller than 2.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setUploading(true);
      try {
        await uploadAdminImage(reader.result, {
          originalName: file.name,
          category: uploadCategory,
          altText: uploadAltText.trim() || file.name,
        });
        setUploadAltText('');
        onToast('Asset uploaded to Media Library.');
        await loadMedia();
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Failed to upload image.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onToast(`URL: ${asset.url}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="studio-card flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Category Tag</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            >
              <option value="projects">Projects</option>
              <option value="portrait">Portrait</option>
              <option value="certificates">Certificates</option>
              <option value="blog">Blog</option>
              <option value="general">General</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold">Alt Text / Caption</label>
            <input
              type="text"
              value={uploadAltText}
              onChange={(e) => setUploadAltText(e.target.value)}
              placeholder="Project screenshot or portrait alt text"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
            />
          </div>
        </div>

        <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[#0284C7] px-4 text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]">
          <Upload className="h-4 w-4" />
          <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }}
          />
        </label>
      </div>

      <div className="studio-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <ImageIcon className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Uploaded Assets ({assets.length})</span>
          </h3>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Loading media assets...
          </p>
        ) : assets.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500 dark:border-sky-500/20 dark:text-slate-400">
            No uploaded media files yet. Upload portraits, project screenshots, or certificates above.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-sky-500/20 dark:bg-[#080D16]"
              >
                <div className="aspect-video w-full overflow-hidden bg-slate-100 dark:bg-[#0F1726]">
                  <img
                    src={asset.url}
                    alt={asset.altText || asset.originalName}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div>
                    <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {asset.originalName || asset.filename}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {asset.category} · {(asset.sizeBytes / 1024).toFixed(1)} KB
                    </p>
                    <input
                      type="text"
                      defaultValue={asset.altText}
                      placeholder="Alt text..."
                      onBlur={async (e) => {
                        const val = e.target.value.trim();
                        if (val !== asset.altText) {
                          try {
                            await updateAdminMedia(asset.id, { altText: val });
                            onToast('Alt text saved.');
                          } catch (err) {
                            onError(
                              err instanceof Error
                                ? err.message
                                : 'Failed to update media alt text.'
                            );
                          }
                        }
                      }}
                      className="mt-2 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#0F1726]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(asset)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]"
                    >
                      {copiedId === asset.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedId === asset.id ? 'Copied URL' : 'Copy URL'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${asset.filename}`}
                      onClick={async () => {
                        try {
                          await deleteAdminMedia(asset.id);
                          setAssets((prev) => prev.filter((a) => a.id !== asset.id));
                          onToast('Media asset deleted.');
                        } catch (err) {
                          onError(
                            err instanceof Error
                              ? err.message
                              : 'Failed to delete media asset.'
                          );
                        }
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
