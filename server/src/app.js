import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import responsibilityRoutes from './routes/responsibilities.js';
import dashboardRoutes from './routes/dashboard.js';
import activityRoutes from './routes/activities.js';
import projectRoutes from './routes/projects.js';
import deliverableRoutes from './routes/deliverables.js';
import reportRoutes from './routes/reports.js';
import notificationRoutes from './routes/notifications.js';
import attachmentRoutes from './routes/attachments.js';
import auditLogRoutes from './routes/auditLogs.js';
import reviewRoutes from './routes/reviews.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: process.env.CLIENT_URL || true,
      credentials: true
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'RIF WorkSpace API',
      organisation: 'Rebuild India Foundation',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/responsibilities', responsibilityRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/activities', activityRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/deliverables', deliverableRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/attachments', attachmentRoutes);
  app.use('/api/audit-logs', auditLogRoutes);
  app.use('/api/reviews', reviewRoutes);

  // Serve built frontend in production (or whenever frontend/dist exists)
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use(errorHandler);
  return app;
}
