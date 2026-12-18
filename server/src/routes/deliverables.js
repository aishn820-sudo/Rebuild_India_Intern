import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { deliverableSchema, reviewSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';
import { notifyDirectors, createNotification } from '../utils/notifications.js';
import { recalculateProjectProgress } from '../services/projectProgress.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = express.Router();

// List deliverables
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { internId, responsibilityId, projectId, reviewStatus } = req.query;

    const where = {};
    if (req.user.role === 'INTERN') {
      where.internId = req.user.id;
    } else if (internId) {
      where.internId = Number(internId);
    }

    if (responsibilityId) where.responsibilityId = Number(responsibilityId);
    if (projectId) where.projectId = Number(projectId);
    if (reviewStatus) where.directorReviewStatus = String(reviewStatus);

    const deliverables = await prisma.deliverable.findMany({
      where,
      include: {
        intern: { select: { id: true, name: true, designation: true } },
        responsibility: { select: { id: true, name: true, color: true } },
        project: { select: { id: true, name: true } },
        activity: { select: { id: true, taskTitle: true } },
        attachments: true,
        reviews: {
          include: { reviewer: { select: { id: true, name: true, designation: true } } },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ deliverables });
  } catch (err) {
    next(err);
  }
});

// Get single deliverable
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const deliverable = await prisma.deliverable.findUnique({
      where: { id },
      include: {
        intern: { select: { id: true, name: true, designation: true } },
        responsibility: true,
        project: { select: { id: true, name: true } },
        activity: { select: { id: true, taskTitle: true } },
        attachments: true,
        reviews: {
          include: { reviewer: { select: { id: true, name: true, designation: true } } },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!deliverable) {
      throw new HttpError(404, 'Deliverable not found');
    }

    if (req.user.role === 'INTERN' && deliverable.internId !== req.user.id) {
      throw new HttpError(403, 'You cannot view another intern\'s deliverable');
    }

    res.json({ deliverable });
  } catch (err) {
    next(err);
  }
});

// Create deliverable
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = deliverableSchema.parse(req.body);
    const status = data.submissionStatus || 'SUBMITTED';
    const submissionDate =
      status !== 'NOT_SUBMITTED'
        ? data.submissionDate
          ? new Date(data.submissionDate)
          : new Date()
        : null;

    const created = await prisma.deliverable.create({
      data: {
        title: data.title.trim(),
        description: data.description.trim(),
        internId: req.user.id,
        responsibilityId: data.responsibilityId,
        projectId: data.projectId || null,
        activityId: data.activityId || null,
        submissionDate,
        externalLink: data.externalLink || null,
        submissionStatus: status,
        directorReviewStatus: status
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
      entityType: 'Deliverable',
      entityId: created.id,
      summary: `Created deliverable "${created.title}" (${created.submissionStatus})`
    });

    if (req.user.role === 'INTERN' && status !== 'NOT_SUBMITTED') {
      await notifyDirectors({
        title: 'New Deliverable Submitted',
        message: `${req.user.name} submitted deliverable "${created.title}".`,
        type: 'DELIVERABLE',
        link: `/director/deliverables`
      });
    }

    res.status(201).json({ deliverable: created });
  } catch (err) {
    next(err);
  }
});

// Update deliverable
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.deliverable.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Deliverable not found');
    }

    if (req.user.role === 'INTERN' && existing.internId !== req.user.id) {
      throw new HttpError(403, 'You can only edit your own deliverables');
    }

    const data = deliverableSchema.parse(req.body);
    const nextSubmissionStatus = data.submissionStatus || existing.submissionStatus;
    const nextReviewStatus =
      nextSubmissionStatus === 'SUBMITTED' && existing.directorReviewStatus === 'CHANGES_REQUESTED'
        ? 'SUBMITTED'
        : nextSubmissionStatus === 'SUBMITTED' && existing.directorReviewStatus === 'NOT_SUBMITTED'
        ? 'SUBMITTED'
        : existing.directorReviewStatus;

    const updated = await prisma.deliverable.update({
      where: { id },
      data: {
        title: data.title.trim(),
        description: data.description.trim(),
        responsibilityId: data.responsibilityId,
        projectId: data.projectId || null,
        activityId: data.activityId || null,
        submissionDate: data.submissionDate
          ? new Date(data.submissionDate)
          : nextSubmissionStatus !== 'NOT_SUBMITTED' && !existing.submissionDate
          ? new Date()
          : existing.submissionDate,
        externalLink: data.externalLink || null,
        submissionStatus: nextSubmissionStatus,
        directorReviewStatus: nextReviewStatus
      }
    });

    if (updated.projectId) {
      await recalculateProjectProgress(updated.projectId);
    }

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'Deliverable',
      entityId: id,
      summary: `Updated deliverable "${updated.title}"`
    });

    res.json({ deliverable: updated });
  } catch (err) {
    next(err);
  }
});

// Director: Review deliverable (approve / request changes / under review / comment)
router.post('/:id/review', authenticate, requireRole('DIRECTOR'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const deliverable = await prisma.deliverable.findUnique({
      where: { id },
      include: { intern: { select: { id: true, name: true } } }
    });
    if (!deliverable) {
      throw new HttpError(404, 'Deliverable not found');
    }

    const data = reviewSchema.parse(req.body);
    const nextStatus =
      data.status === 'COMMENT' ? deliverable.directorReviewStatus : data.status;

    const [review, updated] = await prisma.$transaction([
      prisma.review.create({
        data: {
          deliverableId: id,
          internId: deliverable.internId,
          reviewerId: req.user.id,
          status: data.status,
          comments: data.comments.trim()
        },
        include: {
          reviewer: { select: { id: true, name: true, designation: true } }
        }
      }),
      prisma.deliverable.update({
        where: { id },
        data: {
          directorReviewStatus: nextStatus,
          submissionStatus:
            nextStatus === 'APPROVED' || nextStatus === 'CHANGES_REQUESTED'
              ? nextStatus
              : deliverable.submissionStatus,
          directorComments: data.comments.trim()
        }
      })
    ]);

    if (updated.projectId) {
      await recalculateProjectProgress(updated.projectId);
    }

    await logAudit({
      userId: req.user.id,
      action: 'REVIEW',
      entityType: 'Deliverable',
      entityId: id,
      summary: `Reviewed "${deliverable.title}" as ${data.status}`
    });

    await createNotification({
      userId: deliverable.internId,
      title: `Deliverable ${data.status.replace('_', ' ')}`,
      message: `${req.user.name} reviewed "${deliverable.title}": ${data.comments.slice(0, 120)}`,
      type: 'REVIEW',
      link: `/deliverables`
    });

    res.status(201).json({ review, deliverable: updated });
  } catch (err) {
    next(err);
  }
});

// Delete deliverable
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.deliverable.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Deliverable not found');
    }

    if (req.user.role === 'INTERN' && existing.internId !== req.user.id) {
      throw new HttpError(403, 'You can only delete your own deliverables');
    }

    await prisma.deliverable.delete({ where: { id } });
    if (existing.projectId) {
      await recalculateProjectProgress(existing.projectId);
    }

    await logAudit({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'Deliverable',
      entityId: id,
      summary: `Deleted deliverable "${existing.title}"`
    });

    res.json({ message: 'Deliverable deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
