import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import {
  generateReportData,
  getMonthBounds,
  getWeekBounds
} from '../services/reportService.js';
import { streamReportPdf } from '../utils/pdfReport.js';

const router = express.Router();

function resolveInternFilter(req) {
  if (req.user.role === 'INTERN') return req.user.id;
  return req.query.internId ? Number(req.query.internId) : null;
}

router.get('/weekly', authenticate, async (req, res, next) => {
  try {
    const ref = req.query.date ? new Date(String(req.query.date)) : new Date();
    const { start, end } = getWeekBounds(ref);
    const report = await generateReportData({
      startDate: start,
      endDate: end,
      internId: resolveInternFilter(req)
    });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.get('/monthly', authenticate, async (req, res, next) => {
  try {
    const { start, end, year, month } = getMonthBounds(req.query.year, req.query.month);
    const report = await generateReportData({
      startDate: start,
      endDate: end,
      internId: resolveInternFilter(req)
    });
    res.json({ report, year, month });
  } catch (err) {
    next(err);
  }
});

router.get('/custom', authenticate, async (req, res, next) => {
  try {
    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const startDate = req.query.startDate ? String(req.query.startDate) : defaultStart.toISOString();
    const endDate = req.query.endDate ? String(req.query.endDate) : now.toISOString();

    const report = await generateReportData({
      startDate,
      endDate,
      internId: resolveInternFilter(req),
      responsibilityId: req.query.responsibilityId || null,
      projectId: req.query.projectId || null,
      status: req.query.status || null
    });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

function escapeCsv(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

router.get('/export/csv', authenticate, async (req, res, next) => {
  try {
    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const startDate = req.query.startDate ? String(req.query.startDate) : defaultStart.toISOString();
    const endDate = req.query.endDate ? String(req.query.endDate) : now.toISOString();

    const report = await generateReportData({
      startDate,
      endDate,
      internId: resolveInternFilter(req),
      responsibilityId: req.query.responsibilityId || null,
      projectId: req.query.projectId || null,
      status: req.query.status || null
    });

    const headers = [
      'Date',
      'Intern',
      'Task Title',
      'Responsibility',
      'Project',
      'Status',
      'Time Spent (Hours)',
      'Deliverable / Output',
      'Work Performed',
      'Learning / Takeaways',
      'Challenges',
      'Next Steps'
    ];

    const rows = report.activities.map((a) => [
      new Date(a.activityDate).toISOString().slice(0, 10),
      a.intern?.name || '',
      a.taskTitle,
      a.responsibility?.name || '',
      a.project?.name || '',
      a.status,
      a.timeSpentHours,
      a.deliverableOutput || '',
      a.workPerformed,
      a.learningTakeaways || '',
      a.challengesFaced || '',
      a.nextSteps || ''
    ]);

    const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rif-workspace-report.csv"');
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
});

router.get('/export/pdf', authenticate, async (req, res, next) => {
  try {
    const type = String(req.query.type || 'custom');
    const internId = resolveInternFilter(req);

    let start;
    let end;
    let title = 'Custom Activity & Contribution Report';

    if (type === 'weekly') {
      const bounds = getWeekBounds(req.query.date ? new Date(String(req.query.date)) : new Date());
      start = bounds.start;
      end = bounds.end;
      title = 'Weekly Internship Contribution Report';
    } else if (type === 'monthly') {
      const bounds = getMonthBounds(req.query.year, req.query.month);
      start = bounds.start;
      end = bounds.end;
      title = `Monthly Internship Contribution Report (${bounds.month}/${bounds.year})`;
    } else {
      const now = new Date();
      start = req.query.startDate
        ? new Date(String(req.query.startDate))
        : new Date(now.getFullYear(), now.getMonth(), 1);
      end = req.query.endDate ? new Date(String(req.query.endDate)) : now;
    }

    const reportData = await generateReportData({
      startDate: start,
      endDate: end,
      internId,
      responsibilityId: req.query.responsibilityId || null,
      projectId: req.query.projectId || null,
      status: req.query.status || null
    });

    let generatedFor = req.user.role === 'INTERN' ? req.user.name : 'All Interns';
    if (internId && req.user.role === 'DIRECTOR') {
      const intern = await prisma.user.findUnique({
        where: { id: internId },
        select: { name: true, designation: true }
      });
      if (intern) generatedFor = `${intern.name} (${intern.designation})`;
    }

    streamReportPdf(res, {
      title,
      subtitle: 'Rebuild India Foundation — Internship & Contribution Tracker',
      generatedFor,
      reportData
    });
  } catch (err) {
    next(err);
  }
});

export default router;
