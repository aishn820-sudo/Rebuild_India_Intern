import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { reviewSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';
import { createNotification } from '../utils/notifications.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = express.Router();

// Get feedback/review history for an intern
router.get('/intern/:internId', authenticate, async (req, res, next) => {
  try {
    const internId = Number(req.params.internId);
    if (req.user.role === 'INTERN' && req.user.id !== internId) {
      throw new HttpError(403, 'You can only view your own feedback history');
    }

    const reviews = await prisma.review.findMany({
      where: { internId },
      include: {
        reviewer: { select: { id: true, name: true, designation: true } },
        deliverable: { select: { id: true, title: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});

// Director: Add general feedback comment for an intern
router.post('/intern/:internId', authenticate, requireRole('DIRECTOR'), async (req, res, next) => {
  try {
    const internId = Number(req.params.internId);
    const intern = await prisma.user.findUnique({ where: { id: internId } });
    if (!intern) throw new HttpError(404, 'Intern not found');

    const data = reviewSchema.parse({
      status: 'COMMENT',
      comments: req.body.comments
    });

    const review = await prisma.review.create({
      data: {
        internId,
        reviewerId: req.user.id,
        status: data.status,
        comments: data.comments.trim()
      },
      include: {
        reviewer: { select: { id: true, name: true, designation: true } }
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'REVIEW',
      entityType: 'User',
      entityId: internId,
      summary: `Added feedback note for ${intern.name}`
    });

    await createNotification({
      userId: internId,
      title: 'New Director Feedback',
      message: `${req.user.name}: ${data.comments.slice(0, 120)}`,
      type: 'REVIEW',
      link: `/profile`
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

export default router;
