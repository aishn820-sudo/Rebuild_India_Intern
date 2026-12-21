import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { activitySchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';
import { notifyDirectors } from '../utils/notifications.js';
import { recalculateProjectProgress } from '../services/projectProgress.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = express.Router();

// List activities with server-side search, filters, sorting, pagination
router.get('/', authenticate, async (req, res, next) => {
  try {
    const {
      search = '',
      responsibilityId,
      projectId,
      status,
      internId,
      startDate,
      endDate,
      sortBy = 'activityDate',
      sortOrder = 'desc',
      page = '1',
      limit = '15'
    } = req.query;

    const pageNum = Math.max(1, Number(page));
    const pageSize = Math.min(100, Math.max(1, Number(limit)));

    const where = {};

    // Enforce intern isolation
    if (req.user.role === 'INTERN') {
      where.internId = req.user.id;
    } else if (internId) {
      where.internId = Number(internId);
    }

    if (responsibilityId) where.responsibilityId = Number(responsibilityId);
    if (projectId) where.projectId = Number(projectId);
    if (status) where.status = String(status);

    if (startDate || endDate) {
      where.activityDate = {};
      if (startDate) {
        const s = new Date(String(startDate));
        s.setHours(0, 0, 0, 0);
        where.activityDate.gte = s;
      }
      if (endDate) {
        const e = new Date(String(endDate));
        e.setHours(23, 59, 59, 999);
        where.activityDate.lte = e;
      }
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { taskTitle: { contains: q, mode: 'insensitive' } },
        { detailedDescription: { contains: q, mode: 'insensitive' } },
        { workPerformed: { contains: q, mode: 'insensitive' } },
        { deliverableOutput: { contains: q, mode: 'insensitive' } }
      ];
    }

    const allowedSortFields = new Set(['activityDate', 'createdAt', 'taskTitle', 'status', 'timeSpentHours']);
    const orderField = allowedSortFields.has(String(sortBy)) ? String(sortBy) : 'activityDate';
    const orderDir = sortOrder === 'asc' ? 'asc' : 'desc';

    const [total, activities] = await Promise.all([
      prisma.activity.count({ where }),
      prisma.activity.findMany({
        where,
        include: {
          intern: { select: { id: true, name: true, designation: true } },
          responsibility: { select: { id: true, name: true, code: true, color: true } },
          project: { select: { id: true, name: true, status: true } },
          attachments: {
            select: { id: true, originalName: true, mimeType: true, sizeBytes: true, externalUrl: true }
          }
        },
        orderBy: [{ [orderField]: orderDir }, { createdAt: 'desc' }],
        skip: (pageNum - 1) * pageSize,
        take: pageSize
      })
    ]);

    res.json({
      activities,
      pagination: {
        total,
        page: pageNum,
        limit: pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    });
  } catch (err) {
    next(err);
  }
});

// Get single activity + audit history
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const activity = await prisma.activity.findUnique({
      where: { id },
      include: {
        intern: { select: { id: true, name: true, email: true, designation: true } },
        responsibility: true,
        project: { select: { id: true, name: true, status: true } },
        attachments: true,
        deliverables: {
          select: { id: true, title: true, directorReviewStatus: true }
        }
      }
    });

    if (!activity) {
      throw new HttpError(404, 'Activity not found');
    }

    if (req.user.role === 'INTERN' && activity.internId !== req.user.id) {
      throw new HttpError(403, 'You cannot access another intern\'s activity');
    }

    const history = await prisma.auditLog.findMany({
      where: { entityType: 'Activity', entityId: id },
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ activity, history });
  } catch (err) {
    next(err);
  }
});

// Create daily activity
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = activitySchema.parse(req.body);
    const referenceLinks = Array.isArray(data.referenceLinks)
      ? JSON.stringify(data.referenceLinks.filter(Boolean))
      : data.referenceLinks || null;

    const created = await prisma.activity.create({
      data: {
        internId: req.user.id,
        responsibilityId: data.responsibilityId,
        projectId: data.projectId || null,
        activityDate: new Date(data.activityDate),
        taskTitle: data.taskTitle.trim(),
        detailedDescription: data.detailedDescription.trim(),
        workPerformed: data.workPerformed.trim(),
        deliverableOutput: data.deliverableOutput || null,
        status: data.status,
        timeSpentHours: data.timeSpentHours ?? 0,
        learningTakeaways: data.learningTakeaways || null,
        challengesFaced: data.challengesFaced || null,
        nextSteps: data.nextSteps || null,
        referenceLinks
      },
      include: {
        responsibility: { select: { id: true, name: true, color: true } },
        project: { select: { id: true, name: true } }
      }
    });

    if (created.projectId) {
      await recalculateProjectProgress(created.projectId);
    }

    await logAudit({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'Activity',
      entityId: created.id,
      summary: `Logged activity "${created.taskTitle}" (${created.status})`
    });

    if (req.user.role === 'INTERN') {
      await notifyDirectors({
        title: 'New Daily Activity Logged',
        message: `${req.user.name} logged "${created.taskTitle}" under ${created.responsibility.name}.`,
        type: 'ACTIVITY',
        link: `/director/interns/${req.user.id}`
      });
    }

    res.status(201).json({ activity: created });
  } catch (err) {
    next(err);
  }
});

// Update activity
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.activity.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Activity not found');
    }

    if (req.user.role === 'INTERN' && existing.internId !== req.user.id) {
      throw new HttpError(403, 'You can only edit your own activities');
    }

    const data = activitySchema.parse(req.body);
    const referenceLinks = Array.isArray(data.referenceLinks)
      ? JSON.stringify(data.referenceLinks.filter(Boolean))
      : data.referenceLinks || null;

    const updated = await prisma.activity.update({
      where: { id },
      data: {
        responsibilityId: data.responsibilityId,
        projectId: data.projectId || null,
        activityDate: new Date(data.activityDate),
        taskTitle: data.taskTitle.trim(),
        detailedDescription: data.detailedDescription.trim(),
        workPerformed: data.workPerformed.trim(),
        deliverableOutput: data.deliverableOutput || null,
        status: data.status,
        timeSpentHours: data.timeSpentHours ?? 0,
        learningTakeaways: data.learningTakeaways || null,
        challengesFaced: data.challengesFaced || null,
        nextSteps: data.nextSteps || null,
        referenceLinks
      },
      include: {
        responsibility: { select: { id: true, name: true, color: true } },
        project: { select: { id: true, name: true } }
      }
    });

    if (existing.projectId && existing.projectId !== updated.projectId) {
      await recalculateProjectProgress(existing.projectId);
    }
    if (updated.projectId) {
      await recalculateProjectProgress(updated.projectId);
    }

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'Activity',
      entityId: updated.id,
      summary: `Updated activity "${updated.taskTitle}" (status: ${updated.status})`
    });

    res.json({ activity: updated });
  } catch (err) {
    next(err);
  }
});

// Delete activity
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.activity.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Activity not found');
    }

    if (req.user.role === 'INTERN' && existing.internId !== req.user.id) {
      throw new HttpError(403, 'You can only delete your own activities');
    }

    await prisma.activity.delete({ where: { id } });

    if (existing.projectId) {
      await recalculateProjectProgress(existing.projectId);
    }

    await logAudit({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'Activity',
      entityId: id,
      summary: `Deleted activity "${existing.taskTitle}"`
    });

    res.json({ message: 'Activity deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
