import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Lock,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';
import type { CmsCertificate } from '../types/cms';

interface CertificatesSectionProps {
  certificates?: CmsCertificate[];
  onOpenAdmin?: () => void;
}

type OrientationMode = 'landscape' | 'portrait';

interface PlaceholderSlot {
  id: string;
  label: string;
  subtitle: string;
  accentClass: string;
  cornerClass: string;
  stripeColor: string;
}

const EMPTY_FRAME_SLOTS: PlaceholderSlot[] = [
  {
    id: 'slot-upload',
    label: 'Add Certificate',
    subtitle: 'Upload via Admin',
    accentClass: 'bg-slate-50 dark:bg-[#0F172A]',
    cornerClass: 'border-slate-200 dark:border-sky-500/20',
    stripeColor: '',
  },
  {
    id: 'slot-python',
    label: 'Python & Data',
    subtitle: 'Ready to upload',
    accentClass: 'bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/70 dark:from-[#0C1D1B] dark:via-[#0F172A] dark:to-[#0C2124]',
    cornerClass: 'border-emerald-200/70 dark:border-teal-500/20',
    stripeColor: 'bg-teal-500/20',
  },
  {
    id: 'slot-ai',
    label: 'AI & LLMs',
    subtitle: 'Ready to upload',
    accentClass: 'bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/70 dark:from-[#0C172B] dark:via-[#0F172A] dark:to-[#131C33]',
    cornerClass: 'border-sky-200/70 dark:border-sky-500/20',
    stripeColor: 'bg-sky-500/20',
  },
  {
    id: 'slot-web',
    label: 'Web Engineering',
    subtitle: 'Ready to upload',
    accentClass: 'bg-gradient-to-br from-amber-50/80 via-white to-orange-50/60 dark:from-[#1F180D] dark:via-[#0F172A] dark:to-[#201610]',
    cornerClass: 'border-amber-200/70 dark:border-amber-500/20',
    stripeColor: 'bg-amber-500/20',
  },
];

export const CertificatesSection: React.FC<CertificatesSectionProps> = ({
  certificates = [],
  onOpenAdmin,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [orientation, setOrientation] = useState<OrientationMode>('landscape');
  const [panelExpanded, setPanelExpanded] = useState(true);
  const [selectedCertId, setSelectedCertId] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-upload');
  const [previewCert, setPreviewCert] = useState<CmsCertificate | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    certificates.forEach((c) => {
      if (c.category?.trim()) set.add(c.category.trim());
    });
    return ['All', ...Array.from(set)];
  }, [certificates]);

  const visibleCertificates = useMemo(() => {
    if (selectedCategory === 'All') return certificates;
    return certificates.filter((c) => c.category === selectedCategory);
  }, [certificates, selectedCategory]);

  const activeCert = useMemo<CmsCertificate | null>(() => {
    if (visibleCertificates.length === 0) return null;
    if (selectedCertId) {
      const match = visibleCertificates.find((c) => c.id === selectedCertId);
      if (match) return match;
    }
    return visibleCertificates[0];
  }, [visibleCertificates, selectedCertId]);

  const stepSelection = (delta: number) => {
    if (visibleCertificates.length > 0) {
      const idx = activeCert
        ? Math.max(0, visibleCertificates.findIndex((c) => c.id === activeCert.id))
        : 0;
      const next = (idx + delta + visibleCertificates.length) % visibleCertificates.length;
      setSelectedCertId(visibleCertificates[next].id);
      return;
    }
    const slotIdx = Math.max(
      0,
      EMPTY_FRAME_SLOTS.findIndex((s) => s.id === selectedSlotId)
    );
    const nextSlot =
      (slotIdx + delta + EMPTY_FRAME_SLOTS.length) % EMPTY_FRAME_SLOTS.length;
    setSelectedSlotId(EMPTY_FRAME_SLOTS[nextSlot].id);
  };

  const handleOpenAdmin = (e?: React.MouseEvent) => {
    if (onOpenAdmin) {
      e?.preventDefault();
      onOpenAdmin();
    }
  };

  useEffect(() => {
    if (!previewCert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewCert(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewCert]);

  return (
    <section
      id="certificates"
      className="relative overflow-hidden border-b border-slate-200/90 py-16 dark:border-sky-500/15 sm:py-24"
    >
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0369A1] dark:text-[#38BDF8]">
            07. Credentials &amp; Verification
          </p>
          <h2 className="text-balance-heading mt-2 font-display text-[clamp(1.75rem,4.5vw,2.5rem)] font-bold leading-tight tracking-tight text-[#0F172A] dark:text-white">
            Certificates &amp; Achievements
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Verified technical certifications, completed specializations, and credential proofs curated directly through the Admin Console.
          </p>
        </div>

        {/* Soft Periwinkle-Blue Framing Stage (matches reference image) */}
        <div className="mt-10 rounded-[24px] bg-gradient-to-br from-[#7B9CF7] via-[#6F92F3] to-[#6285EC] p-4 shadow-[0_24px_64px_rgba(79,116,227,0.22)] dark:from-[#0F2342] dark:via-[#112A4E] dark:to-[#0C1D36] dark:shadow-[0_28px_72px_rgba(0,0,0,0.55)] sm:p-7 lg:p-10">
          {/* Crisp White Template-Gallery Card */}
          <div className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white shadow-[0_18px_48px_rgba(15,23,42,0.12)] dark:border-sky-500/20 dark:bg-[#0B1220]">
            {/* Top Panel Chrome Header */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-200/90 px-4 py-3.5 dark:border-sky-500/15 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <h3 className="truncate font-display text-sm font-bold text-[#0F172A] dark:text-white sm:text-base">
                  Certificate Gallery
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {certificates.length > 0
                    ? `${visibleCertificates.length} verified`
                    : 'Ready to publish'}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => stepSelection(-1)}
                  aria-label="Select previous certificate"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepSelection(1)}
                  aria-label="Select next certificate"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPanelExpanded((v) => !v)}
                  aria-expanded={panelExpanded}
                  className="ml-1 inline-flex h-8 items-center justify-center rounded-md px-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  {panelExpanded ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {panelExpanded && (
              <div className="px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
                {/* Centered Landscape | Portrait Segmented Control */}
                <div className="flex justify-center">
                  <div
                    role="tablist"
                    aria-label="Certificate layout orientation"
                    className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/90 p-1 dark:border-sky-500/20 dark:bg-[#06090F]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={orientation === 'landscape'}
                      onClick={() => setOrientation('landscape')}
                      className={`inline-flex min-h-[36px] items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                        orientation === 'landscape'
                          ? 'bg-white text-[#0284C7] shadow-xs dark:bg-[#112236] dark:text-[#38BDF8]'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <RectangleHorizontal className="h-3.5 w-3.5" />
                      <span>Landscape</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={orientation === 'portrait'}
                      onClick={() => setOrientation('portrait')}
                      className={`inline-flex min-h-[36px] items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                        orientation === 'portrait'
                          ? 'bg-white text-[#0284C7] shadow-xs dark:bg-[#112236] dark:text-[#38BDF8]'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <RectangleVertical className="h-3.5 w-3.5" />
                      <span>Portrait</span>
                    </button>
                  </div>
                </div>

                {/* Category Filter Tabs (shown when real certificates have multiple categories) */}
                {certificates.length > 0 && categories.length > 1 && (
                  <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`min-h-[34px] rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'border-[#0284C7] bg-[#0284C7]/10 text-[#0284C7] dark:border-[#38BDF8] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-sky-500/20 dark:bg-[#06090F] dark:text-slate-300'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                )}

                {certificates.length === 0 ? (
                  /* Empty state formatted as the exact 4-column reference template grid — zero fabricated credentials */
                  <>
                    <div
                      className={`mt-6 grid gap-4 sm:gap-5 ${
                        orientation === 'landscape'
                          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                          : 'grid-cols-2 sm:grid-cols-4'
                      }`}
                    >
                      {EMPTY_FRAME_SLOTS.map((slot, idx) => {
                        const isSelected = selectedSlotId === slot.id;
                        const isUploadSlot = idx === 0;

                        return (
                          <div key={slot.id} className="relative">
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -top-2.5 -right-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-[#0284C7] text-white shadow-md ring-2 ring-white dark:bg-[#0EA5E9] dark:ring-[#0B1220]"
                              >
                                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedSlotId(slot.id)}
                              onDoubleClick={handleOpenAdmin}
                              aria-pressed={isSelected}
                              className={`group flex h-full w-full flex-col overflow-hidden rounded-[8px] border bg-white p-2 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] dark:bg-[#0F172A] ${
                                isSelected
                                  ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25 shadow-[0_8px_24px_rgba(2,132,199,0.16)] dark:border-[#38BDF8] dark:ring-[#38BDF8]/30'
                                  : 'border-slate-200 hover:border-[#0284C7]/55 hover:shadow-[0_6px_20px_rgba(15,23,42,0.08)] dark:border-sky-500/20 dark:hover:border-[#38BDF8]/60'
                              }`}
                            >
                              <div
                                className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[5px] border p-4 text-center ${slot.accentClass} ${slot.cornerClass} ${
                                  orientation === 'landscape' ? 'aspect-[4/3]' : 'aspect-[3/4]'
                                }`}
                              >
                                {isUploadSlot ? (
                                  <>
                                    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition-colors group-hover:border-[#0284C7]/40 group-hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#06090F] dark:text-slate-400">
                                      <Plus className="h-5 w-5" />
                                    </div>
                                    <span className="mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                      {slot.label}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <div
                                      aria-hidden="true"
                                      className={`absolute -top-6 -right-6 h-20 w-20 rounded-full ${slot.stripeColor} blur-xl`}
                                    />
                                    <div
                                      aria-hidden="true"
                                      className={`absolute -bottom-6 -left-6 h-16 w-16 rounded-full ${slot.stripeColor} blur-xl`}
                                    />
                                    <div className="relative z-10 flex flex-col items-center">
                                      <Award className="h-7 w-7 text-slate-400 transition-colors group-hover:text-[#0284C7] dark:text-slate-500 dark:group-hover:text-[#38BDF8]" />
                                      <div className="mt-3 h-1.5 w-14 rounded-full bg-slate-200/90 dark:bg-slate-700/80" />
                                      <div className="mt-1.5 h-1.5 w-20 rounded-full bg-slate-200/60 dark:bg-slate-700/50" />
                                      <span className="mt-3 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                                        {slot.label}
                                      </span>
                                      <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                                        {slot.subtitle}
                                      </span>
                                    </div>
                                  </>
                                )}
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Clean Bottom Action Strip */}
                    <div className="mt-7 flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-slate-50/85 p-4 dark:border-sky-500/20 dark:bg-[#06090F] sm:flex-row sm:items-center sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100/80 text-[#0284C7] dark:bg-[#0F1E30] dark:text-[#38BDF8]">
                          <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold text-[#0F172A] dark:text-white sm:text-base">
                            Verified Credentials Ready for Publishing
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            Only authentic certificates and verification links are shown here. Upload yours in the Admin Panel anytime.
                          </p>
                        </div>
                      </div>

                      <a
                        href="/admin"
                        onClick={handleOpenAdmin}
                        className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7] whitespace-nowrap"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Manage Certificates in Admin</span>
                      </a>
                    </div>
                  </>
                ) : (
                  /* Real Uploaded Certificates Grid */
                  <>
                    <div
                      className={`mt-6 grid gap-4 sm:gap-5 ${
                        orientation === 'landscape'
                          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                      }`}
                    >
                      {visibleCertificates.map((cert) => {
                        const isSelected = activeCert?.id === cert.id;
                        return (
                          <div key={cert.id} className="relative">
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -top-2.5 -right-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-[#0284C7] text-white shadow-md ring-2 ring-white dark:bg-[#0EA5E9] dark:ring-[#0B1220]"
                              >
                                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedCertId(cert.id)}
                              onDoubleClick={() => setPreviewCert(cert)}
                              aria-pressed={isSelected}
                              className={`group flex h-full w-full flex-col overflow-hidden rounded-[8px] border bg-white p-2 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] dark:bg-[#0F172A] ${
                                isSelected
                                  ? 'border-[#0284C7] ring-2 ring-[#0284C7]/25 shadow-[0_8px_24px_rgba(2,132,199,0.16)] dark:border-[#38BDF8] dark:ring-[#38BDF8]/30'
                                  : 'border-slate-200 hover:border-[#0284C7]/55 hover:shadow-[0_6px_20px_rgba(15,23,42,0.08)] dark:border-sky-500/20 dark:hover:border-[#38BDF8]/60'
                              }`}
                            >
                              <div
                                className={`relative w-full overflow-hidden rounded-[5px] border border-slate-100 bg-slate-100 dark:border-white/5 dark:bg-[#06090F] ${
                                  orientation === 'landscape' ? 'aspect-[4/3]' : 'aspect-[3/4]'
                                }`}
                              >
                                {cert.imageUrl ? (
                                  <img
                                    src={cert.imageUrl}
                                    alt={cert.title}
                                    width={640}
                                    height={480}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-sky-50 dark:from-[#0C121E] dark:to-[#112236]">
                                    <Award className="h-9 w-9 text-[#0284C7] dark:text-[#38BDF8]" />
                                  </div>
                                )}
                              </div>

                              <div className="mt-2.5 px-1 pb-1">
                                <h4 className="truncate font-display text-xs font-bold text-[#0F172A] sm:text-[13px] dark:text-white">
                                  {cert.title}
                                </h4>
                                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                  {cert.issuer}
                                  {cert.date ? ` · ${cert.date}` : ''}
                                </p>
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {activeCert && (
                      <div className="mt-7 flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-slate-50/85 p-4 dark:border-sky-500/20 dark:bg-[#06090F] sm:flex-row sm:items-center sm:p-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                              {activeCert.category || 'Credential'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{activeCert.issuer}</span>
                            {activeCert.date && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{activeCert.date}</span>
                              </>
                            )}
                          </div>
                          <h4 className="mt-1 font-display text-lg font-bold text-[#0F172A] dark:text-white">
                            {activeCert.title}
                          </h4>
                          {activeCert.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                              {activeCert.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewCert(activeCert)}
                            className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#0284C7] hover:text-[#0284C7] dark:border-sky-500/25 dark:bg-[#0F172A] dark:text-white whitespace-nowrap"
                          >
                            Inspect
                          </button>
                          {activeCert.verifyUrl && (
                            <a
                              href={activeCert.verifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7] whitespace-nowrap"
                            >
                              <span>Verify</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {previewCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewCert.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCert(null);
          }}
        >
          <div className="studio-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#0369A1] dark:text-[#7DD3FC]">
                  {previewCert.issuer} {previewCert.date ? `· ${previewCert.date}` : ''}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-white">
                  {previewCert.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                aria-label="Close certificate preview"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-[#0F172A] dark:border-white/10 dark:text-slate-300 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {previewCert.imageUrl && (
              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 dark:border-sky-500/20">
                <img
                  src={previewCert.imageUrl}
                  alt={previewCert.title}
                  width={960}
                  height={640}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="max-h-[55vh] w-full bg-slate-900/5 object-contain dark:bg-black/40"
                />
              </div>
            )}

            {previewCert.credentialId && (
              <p className="mt-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                Credential ID: {previewCert.credentialId}
              </p>
            )}

            {previewCert.description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {previewCert.description}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4 dark:border-white/10">
              {previewCert.imageUrl && (
                <a
                  href={previewCert.imageUrl}
                  download={`${previewCert.title.replace(/\s+/g, '_')}.png`}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-[#0F172A] dark:border-white/10 dark:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Copy</span>
                </a>
              )}
              {previewCert.verifyUrl && (
                <a
                  href={previewCert.verifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#0284C7]"
                >
                  <span>Verify Credential</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
