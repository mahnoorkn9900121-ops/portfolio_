import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { fetchReportSummary } from '../../services/api';

export async function downloadPortfolioPdfReport(params: {
  from?: string;
  to?: string;
  granularity?: string;
}): Promise<void> {
  const summary = await fetchReportSummary(params);
  const { analytics, projects, recentMessages, generatedAt } = summary;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  // Midnight Navy Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 595.28, 86, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFontSize(18);
  doc.text('Portfolio Analytics & Performance Report', 40, 42);
  doc.setFontSize(10);
  doc.setTextColor(186, 230, 253);
  doc.text(
    `Range: ${analytics.range.from.slice(0, 10)} to ${analytics.range.to.slice(0, 10)}   |   Generated: ${generatedAt.slice(0, 10)}`,
    40,
    64
  );

  let yPos = 110;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('1. Executive KPIs', 40, yPos);

  autoTable(doc, {
    startY: yPos + 8,
    theme: 'grid',
    headStyles: { fillColor: [2, 132, 199], textColor: [255, 255, 255] },
    styles: { fontSize: 9 },
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      [
        'Total Visitors',
        String(analytics.overview.totalVisitors),
        'Total Page Views',
        String(analytics.overview.totalPageViews),
      ],
      [
        'Unique Visitors',
        String(analytics.overview.uniqueVisitors),
        'Returning Visitors',
        String(analytics.overview.returningVisitors),
      ],
      [
        'Daily / Weekly Visitors',
        `${analytics.overview.dailyVisitors} / ${analytics.overview.weeklyVisitors}`,
        'Monthly / Yearly Visitors',
        `${analytics.overview.monthlyVisitors} / ${analytics.overview.yearlyVisitors}`,
      ],
      [
        'CMS Projects',
        String(analytics.overview.totalProjects),
        'Contact Messages (Unread)',
        `${analytics.overview.totalMessages} (${analytics.overview.unreadMessages})`,
      ],
    ],
  });

  const afterKpiY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 230;
  doc.setFontSize(12);
  doc.text('2. Top Countries & Traffic Sources', 40, afterKpiY + 26);

  const countryRows = analytics.countries.slice(0, 10).map((c) => [
    c.name,
    c.code || '-',
    String(c.value),
    String(c.secondary ?? 0),
  ]);

  autoTable(doc, {
    startY: afterKpiY + 34,
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    styles: { fontSize: 9 },
    head: [['Country / Region', 'Code', 'Visitors', 'Page Views']],
    body: countryRows.length > 0 ? countryRows : [['No visitor location data in range', '-', '0', '0']],
  });

  const afterGeoY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 360;
  doc.setFontSize(12);
  doc.text('3. Traffic Sources & Popular Sections', 40, afterGeoY + 26);

  const sourceAndSectionRows = [
    ...analytics.trafficSources.slice(0, 6).map((s) => ['Source', s.name, String(s.value)]),
    ...analytics.popularPages.slice(0, 6).map((p) => ['Section', p.name, String(p.value)]),
  ];

  autoTable(doc, {
    startY: afterGeoY + 34,
    theme: 'striped',
    headStyles: { fillColor: [14, 165, 233], textColor: [255, 255, 255] },
    styles: { fontSize: 9 },
    head: [['Type', 'Name', 'Visits / Views']],
    body:
      sourceAndSectionRows.length > 0
        ? sourceAndSectionRows
        : [['Info', 'No traffic source records in range', '0']],
  });

  doc.addPage();
  doc.setFontSize(12);
  doc.text('4. Portfolio Projects & Contact Inquiries', 40, 46);

  autoTable(doc, {
    startY: 56,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    styles: { fontSize: 9 },
    head: [['Project Title', 'Language', 'Source', 'Featured', 'Live Demo']],
    body: projects.map((p) => [
      p.title,
      p.language,
      p.source,
      p.featured ? 'Yes' : 'No',
      p.hasLiveDemo ? 'Yes' : 'No',
    ]),
  });

  const afterProjY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 220;
  autoTable(doc, {
    startY: afterProjY + 24,
    theme: 'striped',
    headStyles: { fillColor: [2, 132, 199], textColor: [255, 255, 255] },
    styles: { fontSize: 9 },
    head: [['Sender', 'Subject', 'Status', 'Date']],
    body:
      recentMessages.length > 0
        ? recentMessages.map((m) => [
            m.name,
            m.subject,
            m.status.toUpperCase(),
            m.created_at.slice(0, 10),
          ])
        : [['No messages recorded', '-', '-', '-']],
  });

  doc.save(`portfolio-report-${generatedAt.slice(0, 10)}.pdf`);
}
