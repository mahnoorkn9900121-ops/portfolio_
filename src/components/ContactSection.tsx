import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Check,
  CheckCircle2,
  Copy,
  Github,
  Linkedin,
  Mail,
  MessageCircle,
  Send,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { DEVELOPER_PROFILE } from '../data/profile';
import { useLocalStorage, type ThemeMode } from '../hooks/useLocalStorage';
import { useMotionCapabilities } from '../hooks/useMotionCapabilities';
import { submitContactMessage } from '../services/api';
import type { CmsProfile } from '../types/cms';
import type { ContactDraft } from '../types/github';
import { playClickSound, playSuccessSound } from '../utils/soundEffects';
import { MagneticWrapper } from './MagneticButton';

gsap.registerPlugin(ScrollTrigger);

const ContactParticlesCanvas = lazy(
  () => import('./three/ContactParticlesCanvas')
);

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters).'),
  email: z.string().trim().email('Please enter a valid email address.'),
  subject: z.string().trim().min(3, 'Please add a short subject line.'),
  message: z
    .string()
    .trim()
    .min(15, 'Please include a message of at least 15 characters.'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

const zodContactResolver: Resolver<ContactFormValues> = async (values) => {
  const result = contactSchema.safeParse(values);
  if (result.success) {
    return { values: result.data, errors: {} };
  }
  const fieldErrors: Record<string, { type: string; message: string }> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] || 'message');
    if (!fieldErrors[key]) {
      fieldErrors[key] = { type: issue.code, message: issue.message };
    }
  }
  return { values: {}, errors: fieldErrors };
};

interface ContactSectionProps {
  theme: ThemeMode;
  profile?: CmsProfile;
}

const EMPTY_DRAFT: ContactDraft = {
  name: '',
  email: '',
  subject: '',
  message: '',
  updatedAt: '',
};

export const ContactSection: React.FC<ContactSectionProps> = ({ theme, profile }) => {
  const [draft, setDraft, clearDraft] = useLocalStorage<ContactDraft>(
    'mk_portfolio_contact_draft',
    EMPTY_DRAFT
  );
  const [submittedMessage, setSubmittedMessage] = useState<ContactDraft | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const { reducedMotion } = useMotionCapabilities();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodContactResolver,
    defaultValues: {
      name: draft.name,
      email: draft.email,
      subject: draft.subject,
      message: draft.message,
    },
  });

  const watched = watch();

  const hasDraftContent = Boolean(
    watched.name?.trim() ||
      watched.email?.trim() ||
      watched.subject?.trim() ||
      watched.message?.trim()
  );

  useEffect(() => {
    if (!hasDraftContent) return;
    setDraft({
      name: watched.name || '',
      email: watched.email || '',
      subject: watched.subject || '',
      message: watched.message || '',
      updatedAt: new Date().toISOString(),
    });
  }, [hasDraftContent, watched.name, watched.email, watched.subject, watched.message, setDraft]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const displayName = profile?.displayName || DEVELOPER_PROFILE.displayName;
  const emailAddress = profile?.email || DEVELOPER_PROFILE.email;
  const githubUrl = profile?.githubUrl || DEVELOPER_PROFILE.githubUrl;
  const linkedinUrl = profile?.linkedinUrl || DEVELOPER_PROFILE.linkedinUrl;

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-contact-reveal]', {
        y: 22,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const onValidSubmit = async (values: ContactFormValues) => {
    setSubmitError(null);
    setSubmittedMessage(null);
    try {
      await submitContactMessage(values);
      playSuccessSound();
      setSubmittedMessage({ ...values, updatedAt: new Date().toISOString() });
      clearDraft();
      reset({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to send message right now. Please try again.'
      );
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(emailAddress);
      playClickSound();
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // Fallback ignored safely
    }
  };

  const buildMailtoHref = (payload: ContactDraft) => {
    const subject = encodeURIComponent(`[Portfolio] ${payload.subject}`);
    const body = encodeURIComponent(
      `From: ${payload.name} (${payload.email})\n\n${payload.message}`
    );
    return `mailto:${emailAddress}?subject=${subject}&body=${body}`;
  };

  const buildWhatsAppHref = (payload?: Partial<ContactDraft>) => {
    const lines = [`Hello ${displayName}, I am reaching out from your portfolio.`];
    if (payload?.name?.trim()) lines.push(`Name: ${payload.name.trim()}`);
    if (payload?.email?.trim()) lines.push(`Email: ${payload.email.trim()}`);
    if (payload?.subject?.trim()) lines.push(`Subject: ${payload.subject.trim()}`);
    if (payload?.message?.trim()) lines.push(`Message: ${payload.message.trim()}`);
    return `https://wa.me/${DEVELOPER_PROFILE.whatsappNumber}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative overflow-hidden py-16 sm:py-24"
    >
      <Suspense fallback={null}>
        <ContactParticlesCanvas theme={theme} />
      </Suspense>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div data-contact-reveal className="mx-auto max-w-3xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0369A1] dark:text-[#38BDF8]">
            09. Direct Channels &amp; Inquiry
          </p>
          <h2 className="text-balance-heading mt-2 font-display text-[clamp(1.875rem,5vw,3rem)] font-bold leading-tight tracking-tight text-[#0F172A] dark:text-white">
            Let’s Work Together.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Open to Python, AI &amp; full-stack engineering roles, data workflows, and creative remote web collaborations.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <MagneticWrapper strength={0.18}>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-card group inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-medium text-[#0F172A] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0EA5E9]/60 hover:text-[#0284C7] dark:text-white dark:hover:text-[#38BDF8] whitespace-nowrap"
              >
                <Github className="h-4 w-4 transition-transform duration-150 group-hover:scale-110" />
                <span>GitHub</span>
              </a>
            </MagneticWrapper>

            <MagneticWrapper strength={0.18}>
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-card group inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-medium text-[#0F172A] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0EA5E9]/60 hover:text-[#0284C7] dark:text-white dark:hover:text-[#38BDF8] whitespace-nowrap"
              >
                <Linkedin className="h-4 w-4 transition-transform duration-150 group-hover:scale-110" />
                <span>LinkedIn</span>
              </a>
            </MagneticWrapper>

            <MagneticWrapper strength={0.18}>
              <a
                href={buildWhatsAppHref()}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-card group inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border-emerald-500/35 px-5 py-2.5 text-sm font-medium text-emerald-700 transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-50 dark:border-emerald-500/35 dark:text-emerald-400 dark:hover:bg-emerald-950/30 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 transition-transform duration-150 group-hover:scale-110" />
                <span>WhatsApp · {DEVELOPER_PROFILE.whatsappDisplay}</span>
              </a>
            </MagneticWrapper>

            <MagneticWrapper strength={0.18} className="max-w-full">
              <a
                href={`mailto:${emailAddress}`}
                className="studio-card group inline-flex min-h-[44px] max-w-full min-w-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-[#0F172A] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0EA5E9]/60 hover:text-[#0284C7] dark:text-white dark:hover:text-[#38BDF8] sm:px-5"
              >
                <Mail className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110" />
                <span className="truncate">{emailAddress}</span>
              </a>
            </MagneticWrapper>

            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="Copy email address"
              className="studio-card inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#0369A1] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0EA5E9]/60 dark:text-[#7DD3FC] whitespace-nowrap"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied Email</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div data-contact-reveal className="mx-auto mt-10 max-w-3xl">
          <div className="studio-card rounded-2xl border-sky-500/20 p-6 shadow-[0_0_50px_rgba(14,165,233,0.08)] sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#0F172A] dark:text-white">
                Send a Message
              </h3>
              {hasDraftContent && (
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Draft auto-saved locally
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearDraft();
                      reset({ name: '', email: '', subject: '', message: '' });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
              >
                {submitError}
              </div>
            )}

            {submittedMessage && (
              <div
                role="status"
                className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                <div className="flex items-start gap-3">
                  {!reducedMotion ? (
                    <svg
                      viewBox="0 0 32 32"
                      className="h-7 w-7 shrink-0"
                      fill="none"
                      aria-hidden="true"
                    >
                      <motion.circle
                        cx="16"
                        cy="16"
                        r="13"
                        stroke="#0EA5E9"
                        strokeWidth="2.4"
                        initial={{ pathLength: 0, opacity: 0.4 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                      />
                      <motion.path
                        d="M10.5 16.5L14.2 20.2L22 12.2"
                        stroke="#10B981"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.35, delay: 0.18, ease: 'easeOut' }}
                      />
                    </svg>
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-semibold">
                      Message received by {displayName}
                    </p>
                    <p className="mt-1 text-sm opacity-90">
                      Thanks, {submittedMessage.name}. Your inquiry has been saved to the portfolio inbox. Tap below to send your details directly to WhatsApp ({DEVELOPER_PROFILE.whatsappDisplay}).
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2.5">
                      <a
                        href={buildWhatsAppHref(submittedMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Send on WhatsApp</span>
                      </a>
                      <a
                        href={buildMailtoHref(submittedMessage)}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-emerald-700/30 bg-white px-3.5 py-1.5 text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Open in Mail App</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setSubmittedMessage(null)}
                        className="text-xs font-medium underline underline-offset-2"
                      >
                        Compose another
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit(onValidSubmit)} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-medium text-[#0F172A] dark:text-slate-200"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    {...register('name')}
                    aria-invalid={Boolean(errors.name)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-base text-[#0F172A] transition-colors placeholder:text-slate-500 focus:border-[#0284C7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/15 dark:border-sky-500/20 dark:bg-[#080D16] dark:text-white dark:focus:border-[#38BDF8] dark:focus:ring-[#38BDF8]/20 sm:text-sm"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-medium text-[#0F172A] dark:text-slate-200"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    {...register('email')}
                    aria-invalid={Boolean(errors.email)}
                    placeholder="alex@company.com"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-base text-[#0F172A] transition-colors placeholder:text-slate-500 focus:border-[#0284C7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/15 dark:border-sky-500/20 dark:bg-[#080D16] dark:text-white dark:focus:border-[#38BDF8] dark:focus:ring-[#38BDF8]/20 sm:text-sm"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-sm font-medium text-[#0F172A] dark:text-slate-200"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  {...register('subject')}
                  aria-invalid={Boolean(errors.subject)}
                  placeholder="Python / AI / Full-Stack Opportunity"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-base text-[#0F172A] transition-colors placeholder:text-slate-500 focus:border-[#0284C7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/15 dark:border-sky-500/20 dark:bg-[#080D16] dark:text-white dark:focus:border-[#38BDF8] dark:focus:ring-[#38BDF8]/20 sm:text-sm"
                />
                {errors.subject && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.subject.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-sm font-medium text-[#0F172A] dark:text-slate-200"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  {...register('message')}
                  aria-invalid={Boolean(errors.message)}
                  placeholder="Share details about your team, timeline, or project goals..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base text-[#0F172A] transition-colors placeholder:text-slate-500 focus:border-[#0284C7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/15 dark:border-sky-500/20 dark:bg-[#080D16] dark:text-white dark:focus:border-[#38BDF8] dark:focus:ring-[#38BDF8]/20 sm:text-sm"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <MagneticWrapper>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-600/20 transition-all hover:bg-[#0369A1] disabled:opacity-60 dark:bg-[#0EA5E9] dark:text-white dark:shadow-lg dark:shadow-sky-500/25 dark:hover:bg-[#0284C7] sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#06090F]"
                  >
                    <Send className="h-4 w-4" />
                    <span>{isSubmitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </MagneticWrapper>

                <a
                  href={buildWhatsAppHref(watched)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:border-emerald-600 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/35 dark:text-emerald-300 dark:hover:bg-emerald-900/40 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Send on WhatsApp</span>
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
