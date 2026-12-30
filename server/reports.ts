import ExcelJS from 'exceljs';
import type { Response, Router } from 'express';
import express from 'express';
import { buildAnalyticsDashboard } from './analytics.ts';
import { requireAdminAuth, type AuthenticatedRequest } from './auth.ts';
import { db, getCmsProjects } from './db.ts';

function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

function buildReportSummaryData(req: AuthenticatedRequest) {
  const analytics = buildAnalyticsDashboard({
    from: typeof req.query.from === 'string' ? req.query.from : undefined,
    to: typeof req.query.to === 'string' ? req.query.to : undefined,
    granularity:
      typeof req.query.granularity === 'string' ? req.query.granularity : 'daily',
  });

  const projects = getCmsProjects(true);
  const messageStats = db
    .prepare(
      `SELECT status, COUNT(*) AS count FROM contact_messages GROUP BY status`
    )
    .all() as Array<{ status: string; count: number }>;

  const recentMessages = db
    .prepare(
      `SELECT id, name, subject, status, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 25`
    )
    .all() as Array<{
    id: string;
    name: string;
    subject: string;
    status: string;
    created_at: string;
  }>;

  return {
    generatedAt: new Date().toISOString(),
    analytics,
    projects: projects.map((p) => ({
      title: p.title,
      language: p.language,
      featured: p.featured,
      visible: p.visible,
      source: p.source,
      hasLiveDemo: Boolean(p.liveUrl),
      updatedAt: p.updatedAt,
    })),
    messageSummary: messageStats,
    recentMessages,
  };
}

export function createAdminReportsRouter(): Router {
  const router = express.Router();
  router.use(requireAdminAuth);

  router.get('/summary', (req: AuthenticatedRequest, res: Response) => {
    res.json(buildReportSummaryData(req));
  });

  router.get('/export', async (req: AuthenticatedRequest, res: Response) => {
    const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'csv';
    const summary = buildReportSummaryData(req);
    const { analytics, projects, recentMessages } = summary;
    const dateSlug = new Date().toISOString().slice(0, 10);

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Portfolio Admin Console';
      workbook.created = new Date();

      const kpiSheet = workbook.addWorksheet('Overview KPIs');
      kpiSheet.columns = [
        { header: 'Metric', key: 'metric', width: 32 },
        { header: 'Value', key: 'value', width: 22 },
      ];
      kpiSheet.addRows([
        { metric: 'Total Visitors (Selected Range)', value: analytics.overview.totalVisitors },
        { metric: 'Unique Visitors', value: analytics.overview.uniqueVisitors },
        { metric: 'New Visitors', value: analytics.overview.newVisitors },
        { metric: 'Returning Visitors', value: analytics.overview.returningVisitors },
        { metric: 'Total Page Views', value: analytics.overview.totalPageViews },
        { metric: 'Currently Online', value: analytics.overview.onlineNow },
        { metric: 'Avg. Time per Section (sec)', value: analytics.overview.avgSessionDurationSeconds },
        { metric: 'Daily Visitors (24h)', value: analytics.overview.dailyVisitors },
        { metric: 'Weekly Visitors (7d)', value: analytics.overview.weeklyVisitors },
        { metric: 'Monthly Visitors (30d)', value: analytics.overview.monthlyVisitors },
        { metric: 'Yearly Visitors (365d)', value: analytics.overview.yearlyVisitors },
        { metric: 'Total CMS Projects', value: analytics.overview.totalProjects },
        { metric: 'CV Downloads', value: analytics.overview.cvDownloads },
        { metric: 'AI Chatbot Interactions', value: analytics.overview.chatbotInteractions },
        { metric: 'Project Detail Clicks', value: analytics.overview.projectClicks },
        { metric: 'Total Contact Messages', value: analytics.overview.totalMessages },
        { metric: 'Unread Messages', value: analytics.overview.unreadMessages },
      ]);
      kpiSheet.getRow(1).font = { bold: true };

      const trendSheet = workbook.addWorksheet('Traffic Timeline');
      trendSheet.columns = [
        { header: 'Period', key: 'label', width: 18 },
        { header: 'Visitors', key: 'visitors', width: 14 },
        { header: 'Unique Visitors', key: 'uniqueVisitors', width: 18 },
        { header: 'Page Views', key: 'pageViews', width: 14 },
      ];
      trendSheet.addRows(analytics.timeSeries);
      trendSheet.getRow(1).font = { bold: true };

      const geoSheet = workbook.addWorksheet('Visitor Locations');
      geoSheet.columns = [
        { header: 'Country', key: 'name', width: 28 },
        { header: 'Country Code', key: 'code', width: 14 },
        { header: 'Visitors', key: 'value', width: 14 },
        { header: 'Page Views', key: 'secondary', width: 14 },
      ];
      geoSheet.addRows(analytics.countries);
      geoSheet.getRow(1).font = { bold: true };

      const sourcesSheet = workbook.addWorksheet('Sources & Devices');
      sourcesSheet.columns = [
        { header: 'Category', key: 'category', width: 20 },
        { header: 'Name', key: 'name', width: 28 },
        { header: 'Count', key: 'value', width: 14 },
      ];
      const combinedRows = [
        ...analytics.trafficSources.map((s) => ({ category: 'Traffic Source', name: s.name, value: s.value })),
        ...analytics.devices.map((d) => ({ category: 'Device Type', name: d.name, value: d.value })),
        ...analytics.browsers.map((b) => ({ category: 'Browser', name: b.name, value: b.value })),
        ...analytics.popularPages.map((p) => ({ category: 'Popular Section', name: p.name, value: p.value })),
      ];
      sourcesSheet.addRows(combinedRows);
      sourcesSheet.getRow(1).font = { bold: true };

      const projSheet = workbook.addWorksheet('Projects & Contacts');
      projSheet.columns = [
        { header: 'Title', key: 'title', width: 28 },
        { header: 'Language', key: 'language', width: 16 },
        { header: 'Featured', key: 'featured', width: 12 },
        { header: 'Visible', key: 'visible', width: 12 },
        { header: 'Has Live Demo', key: 'hasLiveDemo', width: 16 },
      ];
      projSheet.addRows(projects);
      projSheet.getRow(1).font = { bold: true };

      if (recentMessages.length > 0) {
        projSheet.addRow({});
        projSheet.addRow({ title: 'Contact Messages Summary' });
        recentMessages.forEach((m) => {
          projSheet.addRow({
            title: m.subject,
            language: m.name,
            featured: m.status,
            visible: m.created_at.slice(0, 10),
          });
        });
      }

      const buffer = await workbook.xlsx.writeBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="portfolio-analytics-${dateSlug}.xlsx"`
      );
      res.send(Buffer.from(buffer));
      return;
    }

    // Default: RFC-4180 UTF-8 CSV with BOM
    const lines: string[] = [];
    lines.push('SECTION,METRIC,DETAIL,VALUE');
    lines.push(['Overview', 'Total Visitors', `${analytics.range.from.slice(0, 10)} to ${analytics.range.to.slice(0, 10)}`, analytics.overview.totalVisitors].map(sanitizeCsvCell).join(','));
    lines.push(['Overview', 'Unique Visitors', '', analytics.overview.uniqueVisitors].map(sanitizeCsvCell).join(','));
    lines.push(['Overview', 'Returning Visitors', '', analytics.overview.returningVisitors].map(sanitizeCsvCell).join(','));
    lines.push(['Overview', 'Total Page Views', '', analytics.overview.totalPageViews].map(sanitizeCsvCell).join(','));
    lines.push(['Overview', 'Total Projects', '', analytics.overview.totalProjects].map(sanitizeCsvCell).join(','));
    lines.push(['Overview', 'Total Contact Messages', `Unread: ${analytics.overview.unreadMessages}`, analytics.overview.totalMessages].map(sanitizeCsvCell).join(','));

    for (const pt of analytics.timeSeries) {
      lines.push(['TimeSeries', pt.label, `PageViews: ${pt.pageViews}`, pt.visitors].map(sanitizeCsvCell).join(','));
    }
    for (const c of analytics.countries) {
      lines.push(['Country', c.name, c.code || '', c.value].map(sanitizeCsvCell).join(','));
    }
    for (const s of analytics.trafficSources) {
      lines.push(['TrafficSource', s.name, '', s.value].map(sanitizeCsvCell).join(','));
    }
    for (const p of analytics.popularPages) {
      lines.push(['PopularSection', p.name, `AvgSec: ${p.secondary ?? 0}`, p.value].map(sanitizeCsvCell).join(','));
    }
    for (const pr of projects) {
      lines.push(['Project', pr.title, pr.language, pr.featured ? 'Featured' : 'Standard'].map(sanitizeCsvCell).join(','));
    }

    const csvBody = '\uFEFF' + lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="portfolio-report-${dateSlug}.csv"`
    );
    res.send(csvBody);
  });

  return router;
}
