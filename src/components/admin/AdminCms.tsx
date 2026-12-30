import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createAdminExperience,
  createAdminProject,
  deleteAdminExperience,
  deleteAdminProject,
  fetchAdminCmsAll,
  saveAdminProfile,
  saveAdminSkills,
  syncAdminGithubRepos,
  updateAdminExperience,
  updateAdminProject,
  uploadAdminImage,
} from '../../services/api';
import type {
  CmsBlogPost,
  CmsCertificate,
  CmsChatbotKnowledge,
  CmsExperienceEntry,
  CmsProfile,
  CmsProject,
  CmsSkillCategory,
  ProjectCategory,
  ProjectStatus,
} from '../../types/cms';
import {
  renderSkillIcon,
  resolveDefaultSkillIcon,
  SKILL_ICON_OPTIONS,
} from '../../utils/skillIcons';
import {
  BlogTab,
  CertificatesTab,
  ChatbotKnowledgeTab,
  MediaLibraryTab,
} from './AdminCmsTabs';

type CmsSubTab =
  | 'profile'
  | 'projects'
  | 'skills'
  | 'experience'
  | 'certificates'
  | 'blog'
  | 'chatbot'
  | 'media'
  | 'visibility';

interface AdminCmsProps {
  onCmsChanged: () => void;
}

export const AdminCms: React.FC<AdminCmsProps> = ({ onCmsChanged }) => {
  const [subTab, setSubTab] = useState<CmsSubTab>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [profile, setProfile] = useState<CmsProfile | null>(null);
  const [projects, setProjects] = useState<CmsProject[]>([]);
  const [skills, setSkills] = useState<CmsSkillCategory[]>([]);
  const [experience, setExperience] = useState<CmsExperienceEntry[]>([]);
  const [certificates, setCertificates] = useState<CmsCertificate[]>([]);
  const [blogPosts, setBlogPosts] = useState<CmsBlogPost[]>([]);
  const [chatbotKnowledge, setChatbotKnowledge] = useState<CmsChatbotKnowledge[]>([]);

  // Project editor state
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projForm, setProjForm] = useState({
    title: '',
    repoName: '',
    description: '',
    language: 'TypeScript',
    category: 'Web Applications' as ProjectCategory,
    status: 'Completed' as ProjectStatus,
    featuresText: '',
    challenges: '',
    solution: '',
    learningOutcomes: '',
    screenshotsText: '',
    githubUrl: '',
    liveUrl: '',
    imageUrl: '',
    featured: false,
    visible: true,
    sortOrder: 0,
    source: 'custom' as 'custom' | 'github',
  });

  // Experience editor state
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState({
    period: '',
    category: 'Milestone' as CmsExperienceEntry['category'],
    title: '',
    organization: '',
    description: '',
    highlightsText: '',
    sortOrder: 0,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminCmsAll();
      setProfile(data.profile);
      setProjects(data.projects);
      setSkills(data.skills);
      setExperience(data.experience);
      setCertificates(data.certificates ?? []);
      setBlogPosts(data.blogPosts ?? []);
      setChatbotKnowledge(data.chatbotKnowledge ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load CMS data.');
    } finally {
      setLoading(false);
    }
  };

  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    void loadAll();
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setError(null);
    setFeedback(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3500);
  };

  const handleImageFileUpload = async (
    file: File,
    onUrl: (url: string) => void,
    meta?: { category?: string; altText?: string }
  ) => {
    if (file.size > 2.2 * 1024 * 1024) {
      setError('Image must be smaller than 2.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        setSaving(true);
        const { url } = await uploadAdminImage(reader.result, {
          originalName: file.name,
          category: meta?.category || 'general',
          altText: meta?.altText || file.name,
        });
        onUrl(url);
        showToast('Image uploaded successfully.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Image upload failed.');
      } finally {
        setSaving(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    try {
      const res = await saveAdminProfile(profile);
      setProfile(res.profile);
      showToast('Profile, CV & SEO settings saved.');
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const resetProjForm = () => {
    setEditingProjId(null);
    setProjForm({
      title: '',
      repoName: '',
      description: '',
      language: 'TypeScript',
      category: 'Web Applications',
      status: 'Completed',
      featuresText: '',
      challenges: '',
      solution: '',
      learningOutcomes: '',
      screenshotsText: '',
      githubUrl: '',
      liveUrl: '',
      imageUrl: '',
      featured: false,
      visible: true,
      sortOrder: projects.length,
      source: 'custom',
    });
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      title: projForm.title,
      repoName: projForm.repoName,
      description: projForm.description,
      language: projForm.language,
      category: projForm.category,
      status: projForm.status,
      features: projForm.featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      challenges: projForm.challenges,
      solution: projForm.solution,
      learningOutcomes: projForm.learningOutcomes,
      screenshots: projForm.screenshotsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      githubUrl: projForm.githubUrl,
      liveUrl: projForm.liveUrl,
      imageUrl: projForm.imageUrl,
      featured: projForm.featured,
      visible: projForm.visible,
      sortOrder: projForm.sortOrder,
      source: projForm.source,
    };

    try {
      if (editingProjId) {
        await updateAdminProject(editingProjId, payload);
        showToast('Project updated.');
      } else {
        await createAdminProject(payload);
        showToast('Project created.');
      }
      resetProjForm();
      await loadAll();
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncGithub = async () => {
    setSyncingGithub(true);
    setError(null);
    try {
      const res = await syncAdminGithubRepos();
      setProjects(res.projects);
      showToast(
        `GitHub synced: ${res.added} added, ${res.updated} updated (${res.totalFetched} repos checked).`
      );
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync GitHub repositories.');
    } finally {
      setSyncingGithub(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await deleteAdminProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      showToast('Project deleted.');
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  };

  const handleSaveSkills = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await saveAdminSkills(skills);
      setSkills(res.skills);
      showToast('Skills & categories saved.');
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save skills.');
    } finally {
      setSaving(false);
    }
  };

  const resetExpForm = () => {
    setEditingExpId(null);
    setExpForm({
      period: '',
      category: 'Milestone',
      title: '',
      organization: '',
      description: '',
      highlightsText: '',
      sortOrder: experience.length,
    });
  };

  const handleSaveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      period: expForm.period,
      category: expForm.category,
      title: expForm.title,
      organization: expForm.organization,
      description: expForm.description,
      highlights: expForm.highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      sortOrder: expForm.sortOrder,
    };
    try {
      if (editingExpId) {
        await updateAdminExperience(editingExpId, payload);
        showToast('Timeline entry updated.');
      } else {
        await createAdminExperience(payload);
        showToast('Timeline entry added.');
      }
      resetExpForm();
      await loadAll();
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save timeline entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExperience = async (id: string) => {
    try {
      await deleteAdminExperience(id);
      setExperience((prev) => prev.filter((e) => e.id !== id));
      showToast('Timeline entry deleted.');
      onCmsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  if (loading && !profile) {
    return (
      <div className="studio-card rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading Portfolio CMS...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-sky-500/20 dark:bg-[#0F1726]"
        >
          {(
            [
              ['profile', 'Profile, CV & SEO'],
              ['projects', `Projects (${projects.length})`],
              ['skills', `Skills (${skills.length})`],
              ['experience', `Experience (${experience.length})`],
              ['certificates', `Certificates (${certificates.length})`],
              ['blog', `Blog (${blogPosts.length})`],
              ['chatbot', `AI Knowledge (${chatbotKnowledge.length})`],
              ['media', 'Media Library'],
              ['visibility', 'Section Visibility'],
            ] as Array<[CmsSubTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === id
                  ? 'bg-white text-[#0284C7] shadow-xs dark:bg-[#0284C7] dark:text-white'
                  : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-[#F8FAFC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {feedback && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            {feedback}
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {/* TAB 1: Profile, Hero, About & SEO */}
      {subTab === 'profile' && profile && (
        <form onSubmit={handleSaveProfile} className="studio-card space-y-6 rounded-2xl p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                Display Name
              </label>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                Professional Title
              </label>
              <input
                type="text"
                value={profile.roleTitle}
                onChange={(e) => setProfile({ ...profile, roleTitle: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                Contact Email
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                Location / Availability Line
              </label>
              <input
                type="text"
                value={profile.location}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                GitHub URL
              </label>
              <input
                type="url"
                value={profile.githubUrl}
                onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={profile.linkedinUrl}
                onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 dark:border-sky-500/15">
            <h3 className="font-display text-sm font-bold">Hero Copy &amp; Workspace Visual</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Headline Prefix
                </label>
                <input
                  type="text"
                  value={profile.heroHeadlinePrefix}
                  onChange={(e) =>
                    setProfile({ ...profile, heroHeadlinePrefix: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Headline Accent
                </label>
                <input
                  type="text"
                  value={profile.heroHeadlineAccent}
                  onChange={(e) =>
                    setProfile({ ...profile, heroHeadlineAccent: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Headline Suffix
                </label>
                <input
                  type="text"
                  value={profile.heroHeadlineSuffix}
                  onChange={(e) =>
                    setProfile({ ...profile, heroHeadlineSuffix: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold">Hero Introduction</label>
              <textarea
                rows={3}
                value={profile.heroIntro}
                onChange={(e) => setProfile({ ...profile, heroIntro: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="min-w-[240px] flex-1">
                <label className="block text-xs font-semibold">
                  Studio Photo / Avatar URL
                </label>
                <input
                  type="text"
                  value={profile.heroWorkspaceImage}
                  onChange={(e) =>
                    setProfile({ ...profile, heroWorkspaceImage: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:hover:bg-[#162235]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Image</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleImageFileUpload(f, (url) =>
                        setProfile({ ...profile, heroWorkspaceImage: url })
                      );
                    }
                  }}
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="min-w-[240px] flex-1">
                <label className="block text-xs font-semibold">
                  Personal Portrait Picture URL (Leave blank to keep placeholder slot)
                </label>
                <input
                  type="text"
                  value={profile.portraitImage ?? ''}
                  placeholder="Leave empty for reserved portrait frame or upload your photo..."
                  onChange={(e) =>
                    setProfile({ ...profile, portraitImage: e.target.value })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:hover:bg-[#162235]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Portrait</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleImageFileUpload(f, (url) =>
                        setProfile({ ...profile, portraitImage: url })
                      );
                    }
                  }}
                />
              </label>
              {(profile.portraitImage ?? '').trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setProfile({ ...profile, portraitImage: '' })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 dark:border-sky-500/15">
            <h3 className="font-display text-sm font-bold">About &amp; Career Goals</h3>
            <div className="mt-3 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  About Sidebar Summary
                </label>
                <input
                  type="text"
                  value={profile.aboutSummary}
                  onChange={(e) => setProfile({ ...profile, aboutSummary: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Biography Paragraphs (blank line separated)
                </label>
                <textarea
                  rows={6}
                  value={profile.aboutParagraphs.join('\n\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      aboutParagraphs: e.target.value
                        .split(/\n{2,}/)
                        .map((p) => p.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Career Goals (one per line)
                </label>
                <textarea
                  rows={3}
                  value={profile.careerGoals.join('\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      careerGoals: e.target.value
                        .split('\n')
                        .map((g) => g.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 dark:border-sky-500/15">
            <h3 className="font-display text-sm font-bold">Availability, CV &amp; Resume Content</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Availability Status Badge
                </label>
                <input
                  type="text"
                  value={profile.availabilityStatus ?? ''}
                  onChange={(e) =>
                    setProfile({ ...profile, availabilityStatus: e.target.value })
                  }
                  placeholder="Open to Python & AI Internships / Projects"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  CV Education Line
                </label>
                <input
                  type="text"
                  value={profile.cvEducation ?? ''}
                  onChange={(e) => setProfile({ ...profile, cvEducation: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                CV Executive Summary
              </label>
              <textarea
                rows={3}
                value={profile.cvSummary ?? ''}
                onChange={(e) => setProfile({ ...profile, cvSummary: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  CV Focus Areas (one per line)
                </label>
                <textarea
                  rows={3}
                  value={(profile.cvFocusAreas ?? []).join('\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      cvFocusAreas: e.target.value
                        .split('\n')
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Spoken Languages (one per line)
                </label>
                <textarea
                  rows={3}
                  value={(profile.cvLanguages ?? []).join('\n')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      cvLanguages: e.target.value
                        .split('\n')
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 dark:border-sky-500/15">
            <h3 className="font-display text-sm font-bold">SEO Metadata</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Document Title
                </label>
                <input
                  type="text"
                  value={profile.seoTitle}
                  onChange={(e) => setProfile({ ...profile, seoTitle: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                  Meta Description
                </label>
                <input
                  type="text"
                  value={profile.seoDescription}
                  onChange={(e) => setProfile({ ...profile, seoDescription: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Profile & SEO'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: Projects Manager */}
      {subTab === 'projects' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProject}
            className="studio-card space-y-4 rounded-2xl p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingProjId ? 'Edit Project / Case Study' : 'Add Project or GitHub Override'}
              </h3>
              {editingProjId && (
                <button
                  type="button"
                  onClick={resetProjForm}
                  className="text-xs font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold">Project Title *</label>
              <input
                type="text"
                required
                value={projForm.title}
                onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                placeholder="AI Analytics Suite"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold">
                  GitHub Repo Name
                </label>
                <input
                  type="text"
                  value={projForm.repoName}
                  onChange={(e) => setProjForm({ ...projForm, repoName: e.target.value })}
                  placeholder="SOLIS-ATELIER"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold">Primary Tech</label>
                <input
                  type="text"
                  value={projForm.language}
                  onChange={(e) => setProjForm({ ...projForm, language: e.target.value })}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold">Category</label>
                <select
                  value={projForm.category}
                  onChange={(e) =>
                    setProjForm({ ...projForm, category: e.target.value as ProjectCategory })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                >
                  <option value="AI Projects">AI Projects</option>
                  <option value="Python Projects">Python Projects</option>
                  <option value="Web Applications">Web Applications</option>
                  <option value="Data Analysis">Data Analysis</option>
                  <option value="Full-Stack Applications">Full-Stack Applications</option>
                  <option value="Experimental Projects">Experimental Projects</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold">Status</label>
                <select
                  value={projForm.status}
                  onChange={(e) =>
                    setProjForm({ ...projForm, status: e.target.value as ProjectStatus })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                >
                  <option value="Live">Live</option>
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Prototype">Prototype</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold">Description</label>
              <textarea
                rows={2}
                value={projForm.description}
                onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold">GitHub URL</label>
                <input
                  type="url"
                  value={projForm.githubUrl}
                  onChange={(e) => setProjForm({ ...projForm, githubUrl: e.target.value })}
                  placeholder="https://github.com/..."
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Live Demo URL</label>
                <input
                  type="url"
                  value={projForm.liveUrl}
                  onChange={(e) => setProjForm({ ...projForm, liveUrl: e.target.value })}
                  placeholder="https://..."
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[180px] flex-1">
                <label className="block text-xs font-semibold">Preview Image URL</label>
                <input
                  type="text"
                  value={projForm.imageUrl}
                  onChange={(e) => setProjForm({ ...projForm, imageUrl: e.target.value })}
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
                      void handleImageFileUpload(
                        f,
                        (url) => setProjForm({ ...projForm, imageUrl: url }),
                        { category: 'projects', altText: projForm.title || f.name }
                      );
                    }
                  }}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold">Key Features (one per line)</label>
              <textarea
                rows={2}
                value={projForm.featuresText}
                onChange={(e) => setProjForm({ ...projForm, featuresText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Challenges Faced</label>
              <textarea
                rows={2}
                value={projForm.challenges}
                onChange={(e) => setProjForm({ ...projForm, challenges: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Solution &amp; Architecture</label>
              <textarea
                rows={2}
                value={projForm.solution}
                onChange={(e) => setProjForm({ ...projForm, solution: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Learning Outcomes</label>
              <textarea
                rows={2}
                value={projForm.learningOutcomes}
                onChange={(e) => setProjForm({ ...projForm, learningOutcomes: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Extra Screenshots (one URL per line)</label>
              <textarea
                rows={2}
                value={projForm.screenshotsText}
                onChange={(e) => setProjForm({ ...projForm, screenshotsText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={projForm.featured}
                  onChange={(e) => setProjForm({ ...projForm, featured: e.target.checked })}
                  className="h-4 w-4 accent-[#0284C7]"
                />
                <span>Featured Highlight</span>
              </label>

              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={projForm.visible}
                  onChange={(e) => setProjForm({ ...projForm, visible: e.target.checked })}
                  className="h-4 w-4 accent-[#0284C7]"
                />
                <span>Visible on Portfolio</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
            >
              <Plus className="h-4 w-4" />
              <span>{editingProjId ? 'Update Project' : 'Save Project'}</span>
            </button>
          </form>

          <div className="studio-card rounded-2xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold">
                  Managed Projects &amp; GitHub Overrides
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Sync live repositories from GitHub or customize case studies, screenshots, and featured visibility.
                </p>
              </div>
              <button
                type="button"
                disabled={syncingGithub}
                onClick={() => void handleSyncGithub()}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-[#0F172A] hover:bg-slate-100 disabled:opacity-60 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingGithub ? 'animate-spin' : ''}`} />
                <span>{syncingGithub ? 'Syncing GitHub...' : 'Sync GitHub Repos'}</span>
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 dark:divide-sky-500/15">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {p.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {p.language} · {p.category}
                      </span>
                      {p.featured && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                          <Star className="h-3 w-3 fill-current" /> Featured
                        </span>
                      )}
                      {!p.visible && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-400">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {p.description || 'No custom description.'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProjId(p.id);
                        setProjForm({
                          title: p.title,
                          repoName: p.repoName,
                          description: p.description,
                          language: p.language,
                          category: p.category || 'Web Applications',
                          status: p.status || 'Completed',
                          featuresText: (p.features || []).join('\n'),
                          challenges: p.challenges || '',
                          solution: p.solution || '',
                          learningOutcomes: p.learningOutcomes || '',
                          screenshotsText: (p.screenshots || []).join('\n'),
                          githubUrl: p.githubUrl,
                          liveUrl: p.liveUrl,
                          imageUrl: p.imageUrl,
                          featured: p.featured,
                          visible: p.visible,
                          sortOrder: p.sortOrder,
                          source: p.source,
                        });
                      }}
                      aria-label={`Edit ${p.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await updateAdminProject(p.id, { visible: !p.visible });
                          await loadAll();
                          onCmsChanged();
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : 'Failed to update project visibility.'
                          );
                        }
                      }}
                      aria-label={p.visible ? `Hide ${p.title}` : `Show ${p.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
                    >
                      {p.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProject(p.id)}
                      aria-label={`Delete ${p.title}`}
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
      )}

      {/* TAB 3: Skills Editor */}
      {subTab === 'skills' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Skills, Categories &amp; AI Capabilities
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add, edit, or delete skills, switch categories, tune proficiency levels, and choose technology icons. Changes sync live after saving.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSkills([
                    ...skills,
                    {
                      id: `category-${Date.now().toString(36)}`,
                      title: `0${skills.length + 1}. New Skill Category`,
                      summary: 'Describe this focus area.',
                      icon: 'sparkles',
                      sortOrder: skills.length,
                      items: [
                        {
                          name: 'New Technology',
                          detail: 'Core capability and practical application',
                          level: 0,
                          showProficiency: false,
                          icon: 'sparkles',
                        },
                      ],
                    },
                  ])
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#0F172A] hover:bg-slate-100 dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-[#F8FAFC] dark:hover:bg-[#162235]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Category</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSkills()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-4 text-xs font-medium text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save All Skills'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {skills.map((cat, catIdx) => {
              const catIconKey = cat.icon || resolveDefaultSkillIcon(cat.title, cat.id);

              return (
                <div key={cat.id} className="studio-card space-y-4 rounded-2xl p-5">
                  <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-sky-500/15 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-1 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0369A1] dark:bg-sky-500/15 dark:text-[#38BDF8]">
                        {renderSkillIcon(catIconKey, 'h-5 w-5')}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            aria-label="Category title"
                            value={cat.title}
                            onChange={(e) => {
                              const next = [...skills];
                              next[catIdx] = { ...cat, title: e.target.value };
                              setSkills(next);
                            }}
                            className="h-9 flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                          />
                          <select
                            aria-label="Category icon"
                            value={catIconKey}
                            onChange={(e) => {
                              const next = [...skills];
                              next[catIdx] = { ...cat, icon: e.target.value };
                              setSkills(next);
                            }}
                            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                          >
                            {SKILL_ICON_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                Icon: {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          aria-label="Category summary"
                          value={cat.summary}
                          onChange={(e) => {
                            const next = [...skills];
                            next[catIdx] = { ...cat, summary: e.target.value };
                            setSkills(next);
                          }}
                          className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-start">
                      <button
                        type="button"
                        disabled={catIdx === 0}
                        onClick={() => {
                          if (catIdx === 0) return;
                          const next = [...skills];
                          [next[catIdx - 1], next[catIdx]] = [next[catIdx], next[catIdx - 1]];
                          setSkills(next);
                        }}
                        aria-label="Move category up"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-sky-500/20 dark:text-slate-300 dark:hover:bg-[#162235]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={catIdx === skills.length - 1}
                        onClick={() => {
                          if (catIdx === skills.length - 1) return;
                          const next = [...skills];
                          [next[catIdx + 1], next[catIdx]] = [next[catIdx], next[catIdx + 1]];
                          setSkills(next);
                        }}
                        aria-label="Move category down"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-sky-500/20 dark:text-slate-300 dark:hover:bg-[#162235]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {skills.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSkills(skills.filter((_, i) => i !== catIdx))}
                          aria-label="Remove category"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {cat.items.map((item, itemIdx) => {
                      const itemIconKey =
                        item.icon || resolveDefaultSkillIcon(item.name, cat.id);

                      return (
                        <div
                          key={`${cat.id}-${itemIdx}`}
                          className="grid grid-cols-1 gap-2 rounded-xl bg-slate-100/80 p-3 dark:bg-[#0B1220] lg:grid-cols-12 lg:items-center"
                        >
                          <div className="flex items-center gap-2 lg:col-span-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#0369A1] shadow-2xs dark:bg-[#0F1726] dark:text-[#38BDF8]">
                              {renderSkillIcon(itemIconKey, 'h-4 w-4')}
                            </span>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => {
                                const next = [...skills];
                                const items = [...cat.items];
                                items[itemIdx] = { ...item, name: e.target.value };
                                next[catIdx] = { ...cat, items };
                                setSkills(next);
                              }}
                              placeholder="Skill Name"
                              className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                            />
                          </div>

                          <input
                            type="text"
                            value={item.detail}
                            onChange={(e) => {
                              const next = [...skills];
                              const items = [...cat.items];
                              items[itemIdx] = { ...item, detail: e.target.value };
                              next[catIdx] = { ...cat, items };
                              setSkills(next);
                            }}
                            placeholder="Description / Practical Focus"
                            className="h-8 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] lg:col-span-3"
                          />

                          <select
                            aria-label="Skill icon"
                            value={itemIconKey}
                            onChange={(e) => {
                              const next = [...skills];
                              const items = [...cat.items];
                              items[itemIdx] = { ...item, icon: e.target.value };
                              next[catIdx] = { ...cat, items };
                              setSkills(next);
                            }}
                            className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] lg:col-span-2"
                          >
                            {SKILL_ICON_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          {skills.length > 1 && (
                            <select
                              aria-label="Move skill to category"
                              value={cat.id}
                              onChange={(e) => {
                                const targetId = e.target.value;
                                if (targetId === cat.id) return;
                                const targetIdx = skills.findIndex((c) => c.id === targetId);
                                if (targetIdx < 0) return;
                                const next = skills.map((c) => ({
                                  ...c,
                                  items: [...c.items],
                                }));
                                const [moved] = next[catIdx].items.splice(itemIdx, 1);
                                if (moved) {
                                  next[targetIdx].items.push(moved);
                                  setSkills(next);
                                }
                              }}
                              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16] lg:col-span-2"
                            >
                              {skills.map((targetCat) => (
                                <option key={targetCat.id} value={targetCat.id}>
                                  {targetCat.title.replace(/^\d+\.\s*/, '')}
                                </option>
                              ))}
                            </select>
                          )}

                          <div className="flex items-center justify-between gap-2 lg:col-span-2">
                            <div className="flex flex-1 flex-col gap-1">
                              <div className="flex items-center gap-2">
                                <input
                                  type="range"
                                  aria-label="Skill proficiency percentage"
                                  min={0}
                                  max={100}
                                  value={item.level}
                                  onChange={(e) => {
                                    const val = Number(e.target.value) || 0;
                                    const next = [...skills];
                                    const items = [...cat.items];
                                    items[itemIdx] = {
                                      ...item,
                                      level: val,
                                    };
                                    next[catIdx] = { ...cat, items };
                                    setSkills(next);
                                  }}
                                  className="h-1.5 w-full accent-[#0284C7]"
                                />
                                <span className="w-9 text-right font-mono text-xs font-semibold tabular-nums">
                                  {item.level}%
                                </span>
                              </div>
                              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                <input
                                  type="checkbox"
                                  checked={Boolean(item.showProficiency)}
                                  onChange={(e) => {
                                    const next = [...skills];
                                    const items = [...cat.items];
                                    items[itemIdx] = {
                                      ...item,
                                      showProficiency: e.target.checked,
                                    };
                                    next[catIdx] = { ...cat, items };
                                    setSkills(next);
                                  }}
                                  className="h-3.5 w-3.5 accent-[#0284C7]"
                                />
                                <span>Show % bar</span>
                              </label>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const next = [...skills];
                                next[catIdx] = {
                                  ...cat,
                                  items: cat.items.filter((_, idx) => idx !== itemIdx),
                                };
                                setSkills(next);
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                              aria-label="Delete skill item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        const next = [...skills];
                        next[catIdx] = {
                          ...cat,
                          items: [
                            ...cat.items,
                            {
                              name: 'New Skill',
                              detail: 'Practical capability',
                              level: 0,
                              showProficiency: false,
                              icon: resolveDefaultSkillIcon('', cat.id),
                            },
                          ],
                        };
                        setSkills(next);
                      }}
                      className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Skill to {cat.title.replace(/^\d+\.\s*/, '')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Experience & Education CRUD */}
      {subTab === 'experience' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveExperience}
            className="studio-card space-y-4 rounded-2xl p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingExpId ? 'Edit Timeline Entry' : 'Add Education / Experience'}
              </h3>
              {editingExpId && (
                <button
                  type="button"
                  onClick={resetExpForm}
                  className="text-xs font-medium text-[#0284C7] hover:underline dark:text-[#38BDF8]"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold">Period *</label>
                <input
                  type="text"
                  required
                  value={expForm.period}
                  onChange={(e) => setExpForm({ ...expForm, period: e.target.value })}
                  placeholder="2026 — Present"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Category</label>
                <select
                  value={expForm.category}
                  onChange={(e) =>
                    setExpForm({
                      ...expForm,
                      category: e.target.value as CmsExperienceEntry['category'],
                    })
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
                >
                  <option value="Education">Education</option>
                  <option value="Experience">Experience</option>
                  <option value="Focus Area">Focus Area</option>
                  <option value="Milestone">Milestone</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold">Title *</label>
              <input
                type="text"
                required
                value={expForm.title}
                onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Organization / Track *</label>
              <input
                type="text"
                required
                value={expForm.organization}
                onChange={(e) => setExpForm({ ...expForm, organization: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Description</label>
              <textarea
                rows={3}
                value={expForm.description}
                onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold">Highlights (one per line)</label>
              <textarea
                rows={3}
                value={expForm.highlightsText}
                onChange={(e) => setExpForm({ ...expForm, highlightsText: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-[#0284C7] focus:outline-none dark:border-sky-500/20 dark:bg-[#080D16]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
            >
              <Save className="h-4 w-4" />
              <span>{editingExpId ? 'Update Entry' : 'Add Timeline Entry'}</span>
            </button>
          </form>

          <div className="studio-card rounded-2xl p-6 lg:col-span-7">
            <h3 className="font-display text-base font-bold">Timeline Entries</h3>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-sky-500/15">
              {experience.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="font-mono text-[11px] text-[#0369A1] dark:text-[#7DD3FC]">
                      {entry.period} · {entry.category}
                    </p>
                    <h4 className="mt-0.5 font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {entry.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{entry.organization}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpId(entry.id);
                        setExpForm({
                          period: entry.period,
                          category: entry.category,
                          title: entry.title,
                          organization: entry.organization,
                          description: entry.description,
                          highlightsText: entry.highlights.join('\n'),
                          sortOrder: entry.sortOrder,
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-[#0F172A] dark:border-sky-500/20 dark:bg-[#0F1726] dark:text-slate-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteExperience(entry.id)}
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
      )}

      {/* TAB 5: Certificates CRUD */}
      {subTab === 'certificates' && (
        <CertificatesTab
          certificates={certificates}
          onReload={loadAll}
          onToast={showToast}
          onError={(msg) => setError(msg)}
          onCmsChanged={onCmsChanged}
          uploadImage={handleImageFileUpload}
        />
      )}

      {/* TAB 6: Technical Blog CRUD */}
      {subTab === 'blog' && (
        <BlogTab
          posts={blogPosts}
          onReload={loadAll}
          onToast={showToast}
          onError={(msg) => setError(msg)}
          onCmsChanged={onCmsChanged}
        />
      )}

      {/* TAB 7: AI Chatbot Knowledge & Tester */}
      {subTab === 'chatbot' && (
        <ChatbotKnowledgeTab
          entries={chatbotKnowledge}
          onReload={loadAll}
          onToast={showToast}
          onError={(msg) => setError(msg)}
        />
      )}

      {/* TAB 8: Media Library */}
      {subTab === 'media' && (
        <MediaLibraryTab
          onToast={showToast}
          onError={(msg) => setError(msg)}
        />
      )}

      {/* TAB 9: Section Visibility */}
      {subTab === 'visibility' && profile && (
        <form onSubmit={handleSaveProfile} className="studio-card space-y-5 rounded-2xl p-6">
          <div>
            <h3 className="font-display text-base font-bold">Public Portfolio Section Visibility</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Toggle which sections appear on the live portfolio page and navigation bar.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ['hero', 'Hero & 3D Workspace'],
                ['about', 'About Me & Career Goals'],
                ['skills', 'Skills & 3D Universe'],
                ['projects', 'Projects & Case Studies'],
                ['experience', 'Education & Milestones'],
                ['certificates', 'Certificates & Credentials'],
                ['blog', 'Engineering Notes / Blog'],
                ['contact', 'Contact Form & Links'],
              ] as Array<[keyof CmsProfile['sectionVisibility'], string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-sky-500/20 dark:bg-[#0B1220]"
              >
                <span className="text-sm font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(profile.sectionVisibility[key])}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      sectionVisibility: {
                        ...profile.sectionVisibility,
                        [key]: e.target.checked,
                      },
                    })
                  }
                  className="h-4 w-4 accent-[#0284C7]"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2 text-xs font-medium text-white hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
            >
              <Save className="h-4 w-4" />
              <span>Save Visibility Settings</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
