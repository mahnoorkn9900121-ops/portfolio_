import { trackConversionEvent } from '../services/api';
import type {
  CmsCertificate,
  CmsExperienceEntry,
  CmsProfile,
  CmsProject,
  CmsSkillCategory,
} from '../types/cms';

export async function downloadPortfolioCvPdf(input: {
  profile: CmsProfile;
  projects: CmsProject[];
  skills: CmsSkillCategory[];
  experience: CmsExperienceEntry[];
  certificates: CmsCertificate[];
  sessionId?: string;
  visitorId?: string;
}): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const { profile, projects, skills, experience, certificates, sessionId, visitorId } = input;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 48) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(42);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(2, 132, 199);
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(17, 24, 39);
  doc.text(profile.displayName || 'Mahnoor', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(2, 132, 199);
  doc.text(profile.roleTitle || 'Python Developer | Aspiring AI Developer', margin, y);
  y += 16;

  doc.setFontSize(9.2);
  doc.setTextColor(75, 85, 99);
  const contactLine = [
    profile.location || 'Remote · Worldwide',
    profile.email,
    `github.com/${profile.handle}`,
  ]
    .filter(Boolean)
    .join('  •  ');
  doc.text(contactLine, margin, y);
  y += 12;

  if (profile.linkedinUrl) {
    doc.text(`LinkedIn: ${profile.linkedinUrl}`, margin, y);
    y += 12;
  }

  // Professional Summary
  addSectionHeading('Profile Summary');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(31, 41, 55);
  const summaryText = profile.cvSummary || profile.aboutSummary || profile.heroIntro;
  const summaryLines = doc.splitTextToSize(summaryText, maxWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 13 + 6;

  // Core Skills across active categories
  addSectionHeading('Technical Skills & Technologies');
  skills.forEach((cat) => {
    ensureSpace(32);
    const cleanCatTitle = cat.title.replace(/^\d+\.\s*/, '');
    const skillList = cat.items.map((i) => i.name).join(', ');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.3);
    doc.setTextColor(17, 24, 39);
    doc.text(`${cleanCatTitle}:`, margin, y);
    const labelW = doc.getTextWidth(`${cleanCatTitle}: `);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(55, 65, 81);
    const wrapped = doc.splitTextToSize(skillList, maxWidth - Math.min(labelW, 130));
    doc.text(wrapped, margin + Math.min(labelW, 130), y);
    y += Math.max(1, wrapped.length) * 12.5 + 4;
  });

  // Key Projects (featured or top 6)
  const selectedProjects = projects.filter((p) => p.featured).slice(0, 6);
  const listProjects = selectedProjects.length > 0 ? selectedProjects : projects.slice(0, 6);
  if (listProjects.length > 0) {
    addSectionHeading('Selected Engineering & AI Projects');
    listProjects.forEach((proj) => {
      ensureSpace(50);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(17, 24, 39);
      doc.text(`${proj.title}  (${proj.category || proj.language})`, margin, y);
      y += 12;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(55, 65, 81);
      const descLines = doc.splitTextToSize(proj.description, maxWidth);
      doc.text(descLines, margin, y);
      y += descLines.length * 12 + 2;

      const links = [proj.liveUrl ? `Live: ${proj.liveUrl}` : '', proj.githubUrl ? `GitHub: ${proj.githubUrl}` : '']
        .filter(Boolean)
        .join('   |   ');
      if (links) {
        doc.setFontSize(8.3);
        doc.setTextColor(107, 114, 128);
        doc.text(links, margin, y);
        y += 12;
      }
      y += 4;
    });
  }

  // Learning, Experience & Education Timeline
  if (experience.length > 0) {
    addSectionHeading('Learning Milestones & Focus Areas');
    experience.slice(0, 5).forEach((entry) => {
      ensureSpace(44);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(17, 24, 39);
      doc.text(`${entry.title} — ${entry.organization}`, margin, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(107, 114, 128);
      doc.text(entry.period, pageWidth - margin, y, { align: 'right' });
      y += 12;

      doc.setFontSize(9.1);
      doc.setTextColor(55, 65, 81);
      const lines = doc.splitTextToSize(entry.description, maxWidth);
      doc.text(lines, margin, y);
      y += lines.length * 12 + 5;
    });
  }

  // Genuine Certificates if added in Admin
  if (certificates.length > 0) {
    addSectionHeading('Certificates & Credentials');
    certificates.slice(0, 6).forEach((cert) => {
      ensureSpace(26);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.4);
      doc.setTextColor(17, 24, 39);
      doc.text(`${cert.title} — ${cert.issuer}`, margin, y);
      if (cert.date) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(107, 114, 128);
        doc.text(cert.date, pageWidth - margin, y, { align: 'right' });
      }
      y += 14;
    });
  }

  // Languages & Focus Areas
  if (profile.cvLanguages?.length || profile.cvEducation) {
    addSectionHeading('Education & Languages');
    if (profile.cvEducation) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(31, 41, 55);
      const eduLines = doc.splitTextToSize(profile.cvEducation, maxWidth);
      doc.text(eduLines, margin, y);
      y += eduLines.length * 12 + 4;
    }
    if (profile.cvLanguages?.length) {
      doc.setFontSize(9.1);
      doc.setTextColor(75, 85, 99);
      doc.text(`Languages: ${profile.cvLanguages.join('  •  ')}`, margin, y);
    }
  }

  const cleanSlug = (profile.displayName || 'Mahnoor').replace(/\s+/g, '_');
  doc.save(`${cleanSlug}_CV.pdf`);

  trackConversionEvent({
    eventType: 'cv_download',
    label: `${profile.displayName} CV PDF`,
    sessionId,
    visitorId,
  }).catch(() => undefined);
}
