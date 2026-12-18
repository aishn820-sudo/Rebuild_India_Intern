import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BANNER_CANDIDATES = [
  path.resolve(__dirname, '../../../frontend/src/assets/Rebuild_India.png'),
  path.resolve(__dirname, '../../../frontend/src/Rebuild_India.png')
];

function findBannerPath() {
  return BANNER_CANDIDATES.find((p) => fs.existsSync(p)) || null;
}

export function streamReportPdf(res, { title, subtitle, generatedFor, reportData }) {
  const doc = new PDFDocument({ margin: 45, size: 'A4' });

  const safeFilename = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="rif-${safeFilename}.pdf"`);

  doc.pipe(res);

  const bannerPath = findBannerPath();
  if (bannerPath) {
    doc.image(bannerPath, 45, 22, { fit: [505, 88], align: 'center' });
    doc.y = 122;
  } else {
    doc.rect(0, 0, doc.page.width, 72).fill('#0F2942');
    doc
      .fillColor('#FFFFFF')
      .fontSize(16)
      .font('Helvetica-Bold')
      .text('REBUILD INDIA FOUNDATION', 45, 22);
    doc.y = 88;
  }

  doc
    .fillColor('#4A5568')
    .fontSize(8.5)
    .font('Helvetica')
    .text(`Generated: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })}`, 45, doc.y, {
      align: 'right'
    });

  doc.moveDown(0.5);
  doc.fillColor('#0F2942').fontSize(15).font('Helvetica-Bold').text(title, 45);
  doc.fillColor('#4A5568').fontSize(10).font('Helvetica').text(subtitle);
  if (generatedFor) {
    doc.text(`Prepared for: ${generatedFor}`);
  }
  doc.text(
    `Period: ${new Date(reportData.period.startDate).toLocaleDateString('en-IN')} to ${new Date(
      reportData.period.endDate
    ).toLocaleDateString('en-IN')}`
  );

  doc.moveDown(1);

  // Summary KPI Grid
  const s = reportData.summary;
  doc.fillColor('#0F2942').fontSize(12).font('Helvetica-Bold').text('Executive Summary');
  doc.moveDown(0.4);
  doc.fontSize(10).font('Helvetica').fillColor('#1A202C');
  const summaryLines = [
    `Total Activities Logged: ${s.totalActivities}   |   Completed: ${s.completedActivities}   |   In Progress: ${s.inProgressActivities}   |   Pending: ${s.pendingActivities}`,
    `Total Time Spent: ${s.totalTimeHours} hours   |   Deliverables Submitted: ${s.deliverablesSubmitted} (Approved: ${s.deliverablesApproved})   |   Projects Updated: ${s.projectsUpdatedCount}`
  ];
  summaryLines.forEach((line) => doc.text(line));

  doc.moveDown(1);

  // Responsibility Distribution
  doc.fillColor('#0F2942').fontSize(12).font('Helvetica-Bold').text('Responsibility-Wise Distribution');
  doc.moveDown(0.4);
  doc.fontSize(9.5).font('Helvetica').fillColor('#1A202C');
  for (const item of reportData.responsibilityDistribution) {
    doc.text(`• ${item.name}: ${item.count} activities (${item.completed} completed, ${item.hours} hrs)`);
  }

  doc.moveDown(1);

  // Activities Table Summary
  doc.fillColor('#0F2942').fontSize(12).font('Helvetica-Bold').text('Recorded Activities');
  doc.moveDown(0.4);

  if (reportData.activities.length === 0) {
    doc.fontSize(9.5).font('Helvetica-Oblique').fillColor('#718096').text('No activities recorded for this period.');
  } else {
    for (const act of reportData.activities.slice(0, 40)) {
      if (doc.y > 730) {
        doc.addPage();
      }
      const dateStr = new Date(act.activityDate).toLocaleDateString('en-IN');
      doc
        .fontSize(9.5)
        .font('Helvetica-Bold')
        .fillColor('#0F2942')
        .text(`[${dateStr}] ${act.taskTitle} (${act.status})`, { continued: false });
      doc
        .fontSize(8.5)
        .font('Helvetica')
        .fillColor('#4A5568')
        .text(
          `Responsibility: ${act.responsibility.name}  |  Time: ${act.timeSpentHours}h${
            act.intern?.name ? `  |  Intern: ${act.intern.name}` : ''
          }`
        );
      doc.fillColor('#2D3748').text(act.detailedDescription.slice(0, 260));
      doc.moveDown(0.5);
    }
  }

  // Director Feedback
  if (reportData.reviews.length > 0) {
    if (doc.y > 680) doc.addPage();
    doc.moveDown(0.6);
    doc.fillColor('#0F2942').fontSize(12).font('Helvetica-Bold').text('Director Feedback & Reviews');
    doc.moveDown(0.4);
    for (const rev of reportData.reviews.slice(0, 15)) {
      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor('#1A202C')
        .text(`${rev.deliverable?.title || 'General Feedback'} — ${rev.status}`);
      doc
        .fontSize(8.5)
        .font('Helvetica')
        .fillColor('#4A5568')
        .text(`${rev.comments} (${rev.reviewer?.name || 'Director'})`);
      doc.moveDown(0.4);
    }
  }

  doc.end();
}
