import React from 'react';
import {
  Atom,
  Bot,
  Box,
  Brain,
  Code2,
  Cpu,
  Database,
  Eye,
  Figma,
  Filter,
  Globe,
  Layers,
  MessageSquareCode,
  Network,
  Palette,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';

export interface SkillIconOption {
  id: string;
  label: string;
}

export const SKILL_ICON_OPTIONS: SkillIconOption[] = [
  // Official brand icons
  { id: 'html5', label: 'HTML5' },
  { id: 'css3', label: 'CSS3' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'react', label: 'React.js' },
  { id: 'nextjs', label: 'Next.js' },
  { id: 'tailwind', label: 'Tailwind CSS' },
  { id: 'nodejs', label: 'Node.js' },
  { id: 'express', label: 'Express.js' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'sql', label: 'SQL' },
  { id: 'python', label: 'Python' },
  { id: 'pandas', label: 'Pandas' },
  { id: 'numpy', label: 'NumPy' },
  { id: 'jupyter', label: 'Jupyter' },
  { id: 'threejs', label: 'Three.js' },
  { id: 'webgl', label: 'WebGL' },
  { id: 'gsap', label: 'GSAP' },
  { id: 'git', label: 'Git' },
  { id: 'github', label: 'GitHub' },
  { id: 'vscode', label: 'VS Code' },
  { id: 'vercel', label: 'Vercel' },
  { id: 'vite', label: 'Vite' },
  { id: 'figma', label: 'Figma / UI Design' },
  // Preserved legacy & concept icons
  { id: 'brain', label: 'AI Brain' },
  { id: 'sparkles', label: 'Generative / Motion' },
  { id: 'cpu', label: 'LLM / Compute' },
  { id: 'bot', label: 'AI Agent / Automation' },
  { id: 'network', label: 'Neural / ML Graph' },
  { id: 'message', label: 'NLP / Prompts' },
  { id: 'rag', label: 'RAG / Retrieval' },
  { id: 'dataclean', label: 'Data Cleaning' },
  { id: 'restapi', label: 'REST APIs' },
  { id: 'creative3d', label: '3D Experiences' },
  { id: 'eye', label: 'Computer Vision' },
  { id: 'terminal', label: 'Python / CLI' },
  { id: 'code', label: 'Code / Languages' },
  { id: 'atom', label: 'React / Frameworks' },
  { id: 'palette', label: 'CSS / UI Design' },
  { id: 'layers', label: 'Frontend Architecture' },
  { id: 'server', label: 'Backend / APIs' },
  { id: 'database', label: 'Data / Storage' },
  { id: 'globe', label: 'Web / Cloud' },
  { id: 'wrench', label: 'Tools & Build' },
  { id: 'shield', label: 'Security / Auth' },
  { id: 'zap', label: 'Speed & Optimization' },
];

export function resolveDefaultSkillIcon(name: string, categoryId?: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('html5') || lower === 'html') return 'html5';
  if (lower.includes('css3') || lower === 'css') return 'css3';
  if (lower.includes('typescript')) return 'typescript';
  if (lower.includes('javascript')) return 'javascript';
  if (lower.includes('next.js') || lower.includes('nextjs')) return 'nextjs';
  if (lower.includes('react')) return 'react';
  if (lower.includes('tailwind')) return 'tailwind';
  if (lower.includes('node.js') || lower.includes('nodejs')) return 'nodejs';
  if (lower.includes('express')) return 'express';
  if (lower.includes('sqlite')) return 'sqlite';
  if (lower.includes('rest api') || lower.includes('rest ')) return 'restapi';
  if (lower.includes('three.js') || lower.includes('threejs') || lower.includes('three')) return 'threejs';
  if (lower.includes('webgl')) return 'webgl';
  if (lower.includes('interactive 3d') || lower.includes('3d')) return 'creative3d';
  if (lower.includes('gsap') || lower.includes('scrolltrigger')) return 'gsap';
  if (lower.includes('pandas')) return 'pandas';
  if (lower.includes('numpy')) return 'numpy';
  if (lower.includes('jupyter')) return 'jupyter';
  if (lower.includes('cleaning') || lower.includes('wrangling')) return 'dataclean';
  if (lower.includes('python')) return 'python';
  if (lower.includes('github')) return 'github';
  if (lower === 'git' || lower.includes('git ')) return 'git';
  if (lower.includes('vs code') || lower.includes('vscode')) return 'vscode';
  if (lower.includes('vercel')) return 'vercel';
  if (lower.includes('vite')) return 'vite';
  if (lower.includes('figma') || lower.includes('ui/ux')) return 'figma';
  if (lower.includes('rag')) return 'rag';
  if (lower.includes('sql')) return 'sql';
  if (lower.includes('security') || lower.includes('owasp') || lower.includes('csrf') || lower.includes('auth')) return 'shield';
  if (lower.includes('generative') || lower.includes('llm') || lower.includes('framer')) return 'sparkles';
  if (lower.includes('prompt') || lower.includes('nlp')) return 'message';
  if (lower.includes('neural') || lower.includes('machine learning') || lower.includes('deep learning')) return 'network';
  if (lower.includes('vision')) return 'eye';
  if (lower.includes('automation') || lower.includes('agent') || lower.includes('chatbot')) return 'bot';
  if (lower.includes('artificial intelligence') || lower === 'ai') return 'brain';
  if (lower.includes('node') || lower.includes('server')) return 'server';
  if (lower.includes('database') || lower.includes('data')) return 'database';
  if (lower.includes('web') || lower.includes('seo')) return 'globe';
  if (lower.includes('optimization')) return 'zap';

  switch (categoryId) {
    case 'ai':
      return 'brain';
    case 'python-ecosystem':
      return 'pandas';
    case '3d-creative':
      return 'threejs';
    case 'languages':
      return 'code';
    case 'frontend':
      return 'react';
    case 'backend':
      return 'nodejs';
    case 'tooling':
      return 'wrench';
    case 'cybersecurity':
      return 'shield';
    default:
      return 'sparkles';
  }
}

/**
 * Crisp inline SVG official technology marks — zero external CDN requests,
 * accessible aria-hidden icons, and dual-theme contrast fidelity.
 */
export function renderSkillIcon(iconKey?: string, className = 'h-5 w-5'): React.ReactNode {
  switch (iconKey) {
    case 'html5':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 2l1.64 18.2L12 22l7.36-1.8L21 2H3z" fill="#E34F26" />
          <path d="M12 3.5v16.95l5.95-1.45L19.35 3.5H12z" fill="#EF652A" />
          <path
            d="M12 9.4H8.65l-.22-2.4H12V4.7H5.95l.63 7.05H12V9.4zm0 5.95l-2.6-.7-.17-1.85H6.9l.32 3.65L12 17.8v-2.45z"
            fill="#EBEBEB"
          />
          <path
            d="M12 9.4v2.35h2.9l-.28 2.95-2.62.65v2.45l4.78-1.35.65-7.05H12zm0-4.7v2.3h5.85l.2-2.3H12z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'css3':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3 2l1.64 18.2L12 22l7.36-1.8L21 2H3z" fill="#1572B6" />
          <path d="M12 3.5v16.95l5.95-1.45L19.35 3.5H12z" fill="#33A9DC" />
          <path
            d="M12 9.35H6.38l.2 2.3H12V9.35zm0-4.65H5.95l.22 2.3H12V4.7zm0 10.65l-2.6-.7-.16-1.8H6.92l.32 3.6L12 17.8v-2.45z"
            fill="#EBEBEB"
          />
          <path
            d="M12 9.35v2.3h2.9l-.28 3-2.62.7v2.45l4.78-1.35.64-7.1H12zm0-4.65v2.3h5.85l.2-2.3H12z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'javascript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#F7DF1E" />
          <path
            d="M11.6 17.1c-.4.7-1.1 1.2-2.1 1.2-1 0-1.6-.5-2-1.2l1.4-.9c.25.45.5.8 1.05.8.52 0 .85-.2.85-1V10.6h1.7v6.5h-.9zm3.4-.35c.35.58.8 1.05 1.68 1.05.72 0 1.18-.35 1.18-.85 0-.6-.48-.8-1.3-1.15l-.44-.18c-1.25-.52-2.08-1.18-2.08-2.55 0-1.28.98-2.25 2.5-2.25 1.08 0 1.86.38 2.42 1.38l-1.32.85c-.3-.52-.62-.72-1.1-.72-.5 0-.82.32-.82.72 0 .52.32.72 1.05 1.04l.44.18c1.48.62 2.3 1.25 2.3 2.68 0 1.52-1.2 2.38-2.82 2.38-1.58 0-2.6-.75-3.1-1.74l1.4-.84z"
            fill="#1E293B"
          />
        </svg>
      );

    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#3178C6" />
          <path
            d="M11.3 12.4H8.9v6.2H7.05v-6.2H4.7v-1.55h6.6v1.55zm1.75 4.4c.38.38 1.02.7 1.75.7.72 0 1.12-.3 1.12-.72 0-.42-.3-.65-1.18-1-1.28-.5-2.1-1.15-2.1-2.32 0-1.35 1.12-2.32 2.82-2.32.98 0 1.7.25 2.25.6l-.52 1.48c-.4-.25-.98-.52-1.68-.52-.62 0-1 .28-1 .65 0 .42.36.62 1.25.98 1.32.5 2.02 1.18 2.02 2.35 0 1.4-1.08 2.4-3.02 2.4-1 0-1.92-.28-2.4-.62l.6-1.66z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'react':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#00D8FF" />
          <g fill="none" stroke="#00B4D8" strokeWidth="1.4">
            <ellipse cx="12" cy="12" rx="9.5" ry="3.7" />
            <ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="9.5" ry="3.7" transform="rotate(120 12 12)" />
          </g>
        </svg>
      );

    case 'nextjs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" className="fill-slate-900 dark:fill-white" />
          <path
            d="M8.4 16.4V7.8l7.95 10.1a9.8 9.8 0 001.25-.95L9.1 6.7H7.4v9.7h1zm6.8-8.8h1.1v5.9l-1.1-1.4V7.6z"
            className="fill-white dark:fill-slate-950"
          />
        </svg>
      );

    case 'tailwind':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C15.61 7.15 14.5 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.3.74 1.91 1.35C8.39 16.85 9.5 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C10.61 13.15 9.5 12 7 12z"
            fill="#06B6D4"
          />
        </svg>
      );

    case 'nodejs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 2L3.5 6.9v9.8L12 21.6l8.5-4.9V6.9L12 2z"
            fill="#539E43"
          />
          <path
            d="M12 4.3l6.5 3.75v7.5L12 19.3l-6.5-3.75v-7.5L12 4.3z"
            fill="#68A063"
          />
          <path
            d="M12 7.2c-1.8 0-3.2 1.2-3.2 2.8 0 1.4.9 2.2 2.5 2.5l1.3.25c.75.15 1.05.45 1.05.95 0 .6-.6 1.05-1.6 1.05-.95 0-1.65-.45-1.95-1.2l-1.45.7c.5 1.2 1.75 1.95 3.45 1.95 2 0 3.35-1.08 3.35-2.65 0-1.4-.88-2.2-2.6-2.55l-1.25-.22c-.78-.15-1.08-.4-1.08-.9 0-.55.52-.95 1.42-.95.8 0 1.38.35 1.65.95l1.38-.7C14.48 7.85 13.4 7.2 12 7.2z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'express':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect
            x="2"
            y="4"
            width="20"
            height="16"
            rx="4"
            className="fill-slate-100 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-600"
            strokeWidth="1.2"
          />
          <text
            x="12"
            y="15.5"
            textAnchor="middle"
            className="fill-slate-900 dark:fill-white"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="-0.5"
          >
            ex
          </text>
        </svg>
      );

    case 'sqlite':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#0F80CC" />
          <path
            d="M16.5 6.3c-1.8 1.5-4.3 4.5-5.6 8.3-.3.9-.5 1.8-.6 2.7.8-1.4 2.2-2.8 4-3.7 1.3-.7 2.4-1.8 3.2-3.2.5-.9.9-2.1.6-3.2-.2-.6-.9-1.4-1.6-.9z"
            fill="#E0F2FE"
          />
          <path
            d="M7.5 17.5c.8-2.6 2.4-5.7 5.2-8.4"
            stroke="#38BDF8"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'python':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M11.9 2.5c-4.7 0-4.4 2.05-4.4 2.05l.01 2.12h4.48v.64H5.72S2.5 6.95 2.5 11.78s2.8 4.65 2.8 4.65h1.68v-2.25s-.09-2.8 2.75-2.8h4.73s2.66.04 2.66-2.57V4.95S17.52 2.5 11.9 2.5zm-2.62 1.48a.86.86 0 110 1.72.86.86 0 010-1.72z"
            fill="#3776AB"
          />
          <path
            d="M12.1 21.5c4.7 0 4.4-2.05 4.4-2.05l-.01-2.12h-4.48v-.64h6.27s3.22.36 3.22-4.47-2.8-4.65-2.8-4.65h-1.68v2.25s.09 2.8-2.75 2.8H9.54s-2.66-.04-2.66 2.57v3.86s-.4 2.45 5.22 2.45zm2.62-1.48a.86.86 0 110-1.72.86.86 0 010 1.72z"
            fill="#FFD43B"
          />
        </svg>
      );

    case 'pandas':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="4" width="3" height="10" rx="0.8" fill="#150458" className="dark:fill-indigo-300" />
          <rect x="4" y="15.5" width="3" height="4.5" rx="0.8" fill="#150458" className="dark:fill-indigo-300" />
          <rect x="8.5" y="7" width="3" height="5" rx="0.8" fill="#FFCA00" />
          <rect x="8.5" y="13.5" width="3" height="3.2" rx="0.8" fill="#150458" className="dark:fill-indigo-300" />
          <rect x="13" y="4" width="3" height="16" rx="0.8" fill="#150458" className="dark:fill-indigo-300" />
          <rect x="17.5" y="6.5" width="3" height="4.5" rx="0.8" fill="#E70488" />
          <rect x="17.5" y="12.5" width="3" height="7.5" rx="0.8" fill="#150458" className="dark:fill-indigo-300" />
        </svg>
      );

    case 'numpy':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="12,2 21,7 12,12 3,7" fill="#4DABCF" />
          <polygon points="3,7 12,12 12,22 3,17" fill="#235796" />
          <polygon points="21,7 12,12 12,22 21,17" fill="#4D77CF" />
          <path d="M8 10.5l8 4.6" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.65" />
        </svg>
      );

    case 'jupyter':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M4.2 10.2C6.4 7.7 9 6.6 12 6.6s5.6 1.1 7.8 3.6c-1.8-.9-4.5-1.5-7.8-1.5s-6 .6-7.8 1.5z"
            fill="#F37626"
          />
          <path
            d="M4.2 13.8c2.2 2.5 4.8 3.6 7.8 3.6s5.6-1.1 7.8-3.6c-1.8.9-4.5 1.5-7.8 1.5s-6-.6-7.8-1.5z"
            fill="#F37626"
          />
          <circle cx="17.5" cy="4.2" r="1.4" fill="#767677" />
          <circle cx="6.2" cy="19.5" r="1.5" fill="#9E9E9E" />
          <circle cx="16.4" cy="20" r="1" fill="#616161" />
        </svg>
      );

    case 'threejs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <g
            fill="none"
            strokeWidth="1.5"
            strokeLinejoin="round"
            className="stroke-slate-900 dark:stroke-sky-300"
          >
            <polygon points="4,4 20,9 9,20" />
            <polygon points="4,4 12,6.5 6.5,12" />
            <polygon points="12,6.5 20,9 14.5,14.5" />
            <polygon points="6.5,12 14.5,14.5 9,20" />
            <polygon points="12,6.5 14.5,14.5 6.5,12" fill="rgba(14,165,233,0.18)" />
          </g>
        </svg>
      );

    case 'webgl':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5L12 2.5z"
            fill="none"
            stroke="#990000"
            className="dark:stroke-rose-400"
            strokeWidth="1.6"
          />
          <polygon points="12,6.5 17.5,9.7 12,12.8 6.5,9.7" fill="#0EA5E9" opacity="0.9" />
          <polygon points="6.5,9.7 12,12.8 12,18.2 6.5,15.1" fill="#0284C7" />
          <polygon points="17.5,9.7 12,12.8 12,18.2 17.5,15.1" fill="#14B8A6" />
        </svg>
      );

    case 'gsap':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="4" fill="#0AE448" />
          <path
            d="M6.8 15.2l3.4-6.4h2l-.9 1.7h2.1l-3.4 4.7H6.8zm7.2 0l2.2-6.4h1.9l-2.2 6.4H14z"
            fill="#0B131E"
          />
        </svg>
      );

    case 'git':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M21.4 11.1L12.9 2.6a1.25 1.25 0 00-1.8 0L9.2 4.5l2.25 2.25a1.5 1.5 0 011.9 1.9l2.18 2.18a1.5 1.5 0 11-.9.88l-2.04-2.03v5.34a1.5 1.5 0 11-1.24-.04V9.57a1.5 1.5 0 01-.82-1.97L8.3 5.38 2.6 11.1a1.25 1.25 0 000 1.8l8.5 8.5a1.25 1.25 0 001.8 0l8.5-8.5a1.25 1.25 0 000-1.8z"
            fill="#F05032"
          />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            className="fill-slate-900 dark:fill-white"
            d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49v-1.72c-2.78.62-3.37-1.38-3.37-1.38-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.9 1.56 2.35 1.11 2.92.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0112 6.85c.85 0 1.71.12 2.5.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9v2.81c0 .27.18.6.69.49A10.22 10.22 0 0022 12.23C22 6.58 17.52 2 12 2z"
          />
        </svg>
      );

    case 'vscode':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M17.5 2.3L21 4v16l-3.5 1.7V2.3z" fill="#007ACC" />
          <path d="M17.5 2.3L6.6 12l10.9 9.7v-4.2L10.9 12l6.6-5.5V2.3z" fill="#1F9CF0" />
          <path d="M3 8.2L6.6 12 3 15.8l1.6 1.2 6.3-5-6.3-5L3 8.2z" fill="#0065A9" />
        </svg>
      );

    case 'vercel':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3.5l9.5 16.5H2.5L12 3.5z" className="fill-slate-900 dark:fill-white" />
        </svg>
      );

    case 'vite':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M21 4.2l-8.4 16.4c-.2.4-.8.4-1 0L3 4.2c-.3-.5.1-1.1.7-1L12 4.8l8.3-1.6c.6-.1 1 .5.7 1z" fill="#646CFF" />
          <path
            d="M15.6 2.8L9.9 4c-.2 0-.3.2-.3.4l-.4 6.6c0 .3.3.5.5.4l2-.5c.3-.1.6.2.5.5l-.6 3c-.1.3.2.6.5.5l1.3-.4c.3-.1.6.2.5.5l-1 4.7c-.1.3.3.5.5.2l.1-.1 5.8-11.6c.1-.2 0-.5-.3-.5l-2 .4c-.3.1-.6-.2-.5-.5l1.3-4.3c.1-.3-.2-.6-.5-.5z"
            fill="#FFD62E"
          />
        </svg>
      );

    case 'figma':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M8.5 2h3.5v6.5H8.5a3.25 3.25 0 010-6.5z" fill="#F24E1E" />
          <path d="M12 2h3.5a3.25 3.25 0 010 6.5H12V2z" fill="#FF7262" />
          <path d="M8.5 8.5H12V15H8.5a3.25 3.25 0 010-6.5z" fill="#A259FF" />
          <circle cx="15.25" cy="11.75" r="3.25" fill="#1ABCFE" />
          <path d="M8.5 15H12v3.25a3.25 3.25 0 11-3.5-3.25z" fill="#0ACF83" />
        </svg>
      );

    case 'sql':
      return <Database className={`${className} text-[#0284C7] dark:text-[#38BDF8]`} />;
    case 'rag':
      return <Database className={`${className} text-[#14B8A6] dark:text-[#2DD4BF]`} />;
    case 'dataclean':
      return <Filter className={`${className} text-[#0284C7] dark:text-[#38BDF8]`} />;
    case 'restapi':
      return <Globe className={`${className} text-[#0EA5E9] dark:text-[#38BDF8]`} />;
    case 'creative3d':
      return <Box className={`${className} text-[#0284C7] dark:text-[#2DD4BF]`} />;
    case 'brain':
      return <Brain className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'network':
      return <Network className={className} />;
    case 'message':
      return <MessageSquareCode className={className} />;
    case 'eye':
      return <Eye className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'server':
      return <Server className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'zap':
      return <Zap className={className} />;
    default:
      return <Code2 className={className} />;
  }
}
