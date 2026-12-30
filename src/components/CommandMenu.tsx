import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bot,
  Compass,
  FileDown,
  FolderGit2,
  Lock,
  Moon,
  Search,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CmsProject, CmsSkillCategory } from '../types/cms';
import { playClickSound } from '../utils/soundEffects';

interface CommandItem {
  id: string;
  group: 'Navigation' | 'Actions' | 'Projects' | 'Skills';
  label: string;
  subtitle?: string;
  keywords: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  projects: CmsProject[];
  skills: CmsSkillCategory[];
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onDownloadCv: () => void;
  onOpenAdmin: () => void;
  onOpenAiChat: () => void;
  onSelectProject: (project: CmsProject) => void;
}

export const CommandMenu: React.FC<CommandMenuProps> = ({
  open,
  onClose,
  projects,
  skills,
  theme,
  soundEnabled,
  onToggleTheme,
  onToggleSound,
  onDownloadCv,
  onOpenAdmin,
  onOpenAiChat,
  onSelectProject,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const jumpTo = (hash: string) => {
    onClose();
    const id = hash.replace('#', '');
    window.dispatchEvent(new CustomEvent('portfolio-mount-section', { detail: id }));
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  };

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      {
        id: 'act-cv',
        group: 'Actions',
        label: 'Download CV / Resume (PDF)',
        subtitle: 'Generate up-to-date CV from verified portfolio data',
        keywords: 'cv resume download pdf mahnoor rehman',
        icon: <FileDown className="h-4 w-4 text-[#0EA5E9]" />,
        onSelect: () => {
          onClose();
          onDownloadCv();
        },
      },
      {
        id: 'act-ai',
        group: 'Actions',
        label: 'Ask AI Portfolio Assistant',
        subtitle: 'Chat with RAG-grounded Gemini assistant',
        keywords: 'ai chatbot assistant ask gemini',
        icon: <Bot className="h-4 w-4 text-[#0EA5E9]" />,
        onSelect: () => {
          onClose();
          onOpenAiChat();
        },
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle crisp light / midnight slate theme',
        keywords: 'theme dark light mode color',
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4 text-[#7DD3FC]" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          ),
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-sound',
        group: 'Actions',
        label: soundEnabled ? 'Mute UI Micro-Sounds' : 'Enable Subtle UI Sounds',
        subtitle: 'Web Audio synthesized click & hover feedback',
        keywords: 'sound audio mute volume micro interaction',
        icon: soundEnabled ? (
          <VolumeX className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        ) : (
          <Volume2 className="h-4 w-4 text-[#0EA5E9]" />
        ),
        onSelect: () => {
          onToggleSound();
          onClose();
        },
      },
      {
        id: 'act-admin',
        group: 'Actions',
        label: 'Open Admin Console',
        subtitle: 'Manage CMS, GitHub sync, analytics & chatbot knowledge',
        keywords: 'admin dashboard cms analytics login',
        icon: <Lock className="h-4 w-4 text-[#0EA5E9]" />,
        onSelect: () => {
          onClose();
          onOpenAdmin();
        },
      },
      {
        id: 'nav-hero',
        group: 'Navigation',
        label: 'Hero Overview',
        keywords: 'top hero home',
        icon: <Compass className="h-4 w-4" />,
        onSelect: () => jumpTo('#top'),
      },
      {
        id: 'nav-about',
        group: 'Navigation',
        label: 'About & Engineering Focus',
        keywords: 'about bio remote python',
        icon: <Compass className="h-4 w-4" />,
        onSelect: () => jumpTo('#about'),
      },
      {
        id: 'nav-skills',
        group: 'Navigation',
        label: 'Skills & 3D Skill Universe',
        keywords: 'skills tech stack ai python pandas 3d',
        icon: <Sparkles className="h-4 w-4" />,
        onSelect: () => jumpTo('#skills'),
      },
      {
        id: 'nav-projects',
        group: 'Navigation',
        label: 'Featured Showcase & All Projects',
        keywords: 'projects carousel showcase github repos',
        icon: <FolderGit2 className="h-4 w-4" />,
        onSelect: () => jumpTo('#projects'),
      },
      {
        id: 'nav-certificates',
        group: 'Navigation',
        label: 'Certificates & Achievements',
        keywords: 'certificates credentials achievements',
        icon: <Award className="h-4 w-4" />,
        onSelect: () => jumpTo('#certificates'),
      },
      {
        id: 'nav-contact',
        group: 'Navigation',
        label: 'Contact Mahnoor',
        keywords: 'contact email hire message',
        icon: <Compass className="h-4 w-4" />,
        onSelect: () => jumpTo('#contact'),
      },
    ];

    projects.slice(0, 17).forEach((p) => {
      items.push({
        id: `proj-${p.id}`,
        group: 'Projects',
        label: p.title,
        subtitle: `${p.category} · ${p.language}${p.liveUrl ? ' · Live Demo' : ''}`,
        keywords: `${p.title} ${p.repoName} ${p.category} ${p.language} ${p.description}`,
        icon: <FolderGit2 className="h-4 w-4 text-[#0EA5E9]" />,
        onSelect: () => {
          onClose();
          onSelectProject(p);
        },
      });
    });

    skills.forEach((cat) => {
      cat.items.slice(0, 4).forEach((skill) => {
        items.push({
          id: `skill-${cat.id}-${skill.name}`,
          group: 'Skills',
          label: skill.name,
          subtitle: cat.title.replace(/^\d+\.\s*/, ''),
          keywords: `${skill.name} ${skill.detail} ${cat.title}`,
          icon: <Sparkles className="h-4 w-4 text-neutral-400" />,
          onSelect: () => jumpTo('#skills'),
        });
      });
    });

    return items;
  }, [projects, skills, theme, soundEnabled]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.subtitle || '').toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      playClickSound();
      filtered[activeIndex].onSelect();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Menu"
      className="fixed inset-0 z-[95] flex items-start justify-center bg-black/70 px-4 pt-16 sm:pt-24"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0C121E]">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10">
          <Search className="h-4 w-4 shrink-0 text-[#0EA5E9]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search projects, skills, or actions"
            placeholder="Search projects, Python/AI skills, or actions…"
            className="w-full bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400 sm:text-sm"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-600 dark:text-slate-400">
              No matching command, project, or article found.
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      playClickSound();
                      item.onSelect();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'bg-[#0EA5E9]/10 text-slate-950 dark:bg-[#38BDF8]/15 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.04]">
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{item.label}</div>
                        {item.subtitle && (
                          <div className="truncate text-xs text-slate-600 dark:text-neutral-400">
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-600 dark:text-neutral-400">
                      {item.group}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-black/10 bg-black/[0.02] px-4 py-2 font-mono text-[11px] text-slate-600 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
          <span>↑↓ Navigate · Enter Select · Esc Close</span>
          <span>Cmd/Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};
