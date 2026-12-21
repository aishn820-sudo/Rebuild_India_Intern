import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { projectSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';
import { notifyDirectors, createNotification } from '../utils/notifications.js';
import { recalculateProjectProgress } from '../services/projectProgress.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = express.Router();

// List projects
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, responsibilityId, internId, search = '' } = req.query;

    const where = {};
    if (req.user.role === 'INTERN') {
      where.OR = [
        { createdById: req.user.id },
        { assignments: { some: { userId: req.user.id } } }
      ];
    } else if (internId) {
      where.OR = [
        { createdById: Number(internId) },
        { assignments: { some: { userId: Number(internId) } } }
      ];
    }

    if (status) where.status = String(status);
    if (responsibilityId) where.responsibilityId = Number(responsibilityId);
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.AND = [
        {
          OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }]
        }
      ];
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        responsibility: { select: { id: true, name: true, color: true } },
        createdBy: { select: { id: true, name: true, role: true } },
        assignments: {
          include: {
            user: { select: { id: true, name: true, designation: true } }
          }
        },
        _count: {
          select: { activities: true, deliverables: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ projects });
  } catch (err) {
    next(err);
  }
});

// Get project details with linked activities & deliverables
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        responsibility: true,
        createdBy: { select: { id: true, name: true, email: true } },
        assignments: {
          include: {
            user: { select: { id: true, name: true, email: true, designation: true } }
          }
        },
        activities: {
          include: {
            intern: { select: { id: true, name: true } },
            responsibility: { select: { id: true, name: true, color: true } }
          },
          orderBy: { activityDate: 'desc' }
        },
        deliverables: {
          include: {
            intern: { select: { id: true, name: true } },
            responsibility: { select: { id: true, name: true } }
          },
          orderBy: { updatedAt: 'desc' }
        }
      }
    });

    if (!project) {
      throw new HttpError(404, 'Project not found');
    }

    if (req.user.role === 'INTERN') {
      const isMember =
        project.createdById === req.user.id ||
        project.assignments.some((a) => a.userId === req.user.id);
      if (!isMember) {
        throw new HttpError(403, 'You do not have access to this project');
      }
    }

    res.json({ project });
  } catch (err) {
    next(err);
  }
});

// Create project
router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = projectSchema.parse(req.body);
    const assignedIds = new Set(data.assignedInternIds || []);
    if (req.user.role === 'INTERN') {
      assignedIds.add(req.user.id);
    }

    const created = await prisma.project.create({
      data: {
        name: data.name.trim(),
        description: data.description.trim(),
        responsibilityId: data.responsibilityId,
        startDate: data.startDate ? new Date(data.startDate) : null,
        expectedCompletionDate: data.expectedCompletionDate
          ? new Date(data.expectedCompletionDate)
          : null,
        priority: data.priority,
        status: data.status,
        progressPercentage: data.progressPercentage ?? 0,
        manualProgressOverride: data.manualProgressOverride ?? false,
        notes: data.notes || null,
        createdById: req.user.id,
        assignments: {
          create: Array.from(assignedIds).map((userId) => ({ userId }))
        }
      },
      include: {
        responsibility: { select: { id: true, name: true, color: true } },
        assignments: { include: { user: { select: { id: true, name: true } } } }
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'Project',
      entityId: created.id,
      summary: `Created project "${created.name}"`
    });

    if (req.user.role === 'INTERN') {
      await notifyDirectors({
        title: 'New Project Created',
        message: `${req.user.name} created project "${created.name}".`,
        type: 'PROJECT',
        link: `/projects/${created.id}`
      });
    } else {
      for (const uid of assignedIds) {
        if (uid !== req.user.id) {
          await createNotification({
            userId: uid,
            title: 'Assigned to Project',
            message: `You have been assigned to project "${created.name}".`,
            type: 'PROJECT',
            link: `/projects/${created.id}`
          });
        }
      }
    }

    res.status(201).json({ project: created });
  } catch (err) {
    next(err);
  }
});

// Update project
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.project.findUnique({
      where: { id },
      include: { assignments: true }
    });

    if (!existing) {
      throw new HttpError(404, 'Project not found');
    }

    if (req.user.role === 'INTERN') {
      const isMember =
        existing.createdById === req.user.id ||
        existing.assignments.some((a) => a.userId === req.user.id);
      if (!isMember) {
        throw new HttpError(403, 'You do not have permission to edit this project');
      }
    }

    const data = projectSchema.parse(req.body);

    await prisma.$transaction(async (tx) => {
      if (data.assignedInternIds && req.user.role === 'DIRECTOR') {
        await tx.projectAssignment.deleteMany({ where: { projectId: id } });
        if (data.assignedInternIds.length > 0) {
          await tx.projectAssignment.createMany({
            data: data.assignedInternIds.map((userId) => ({ projectId: id, userId }))
          });
        }
      }

      await tx.project.update({
        where: { id },
        data: {
          name: data.name.trim(),
          description: data.description.trim(),
          responsibilityId: data.responsibilityId,
          startDate: data.startDate ? new Date(data.startDate) : null,
          expectedCompletionDate: data.expectedCompletionDate
            ? new Date(data.expectedCompletionDate)
            : null,
          priority: data.priority,
          status: data.status,
          progressPercentage:
            data.progressPercentage !== undefined
              ? data.progressPercentage
              : existing.progressPercentage,
          manualProgressOverride:
            data.manualProgressOverride !== undefined
              ? data.manualProgressOverride
              : existing.manualProgressOverride,
          notes: data.notes || null
        }
      });
    });

    await recalculateProjectProgress(id);

    const updated = await prisma.project.findUnique({
      where: { id },
      include: {
        responsibility: { select: { id: true, name: true, color: true } },
        assignments: { include: { user: { select: { id: true, name: true } } } }
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'Project',
      entityId: id,
      summary: `Updated project "${updated.name}" (${updated.status}, ${updated.progressPercentage}%)`
    });

    if (req.user.role === 'INTERN') {
      await notifyDirectors({
        title: 'Project Updated',
        message: `${req.user.name} updated project "${updated.name}" (${updated.status}).`,
        type: 'PROJECT',
        link: `/projects/${id}`
      });
    }

    res.json({ project: updated });
  } catch (err) {
    next(err);
  }
});

// Delete project
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, 'Project not found');
    }

    if (req.user.role === 'INTERN' && existing.createdById !== req.user.id) {
      throw new HttpError(403, 'You can only delete projects you created');
    }

    await prisma.project.delete({ where: { id } });

    await logAudit({
      userId: req.user.id,
      action: 'DELETE',
      entityType: 'Project',
      entityId: id,
      summary: `Deleted project "${existing.name}"`
    });

    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
