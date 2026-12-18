import express from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { createUserSchema, updateUserSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';
import { createNotification } from '../utils/notifications.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = express.Router();

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  accountStatus: true,
  college: true,
  designation: true,
  reportingTo: true,
  internshipDuration: true,
  startDate: true,
  phone: true,
  bio: true,
  isActive: true,
  createdAt: true,
  updatedAt: true
};

// Director: list all users (optionally filter by role)
router.get('/', authenticate, requireRole('DIRECTOR'), async (req, res, next) => {
  try {
    const { role } = req.query;
    const users = await prisma.user.findMany({
      where: role ? { role: String(role) } : undefined,
      select: {
        ...userSelect,
        _count: {
          select: {
            activities: true,
            deliverables: true,
            projectAssignments: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// Director: create intern or director account (no public registration)
router.post('/', authenticate, requireRole('DIRECTOR'), async (req, res, next) => {
  try {
    const data = createUserSchema.parse(req.body);
    const normalizedEmail = data.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new HttpError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const created = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: data.role,
        designation: data.designation,
        reportingTo: data.reportingTo,
        internshipDuration: data.internshipDuration,
        startDate: data.startDate ? new Date(data.startDate) : null,
        phone: data.phone || null,
        bio: data.bio || null
      },
      select: userSelect
    });

    await logAudit({
      userId: req.user.id,
      action: 'USER_MANAGE',
      entityType: 'User',
      entityId: created.id,
      summary: `Created ${created.role} account for ${created.name} (${created.email})`
    });

    res.status(201).json({ user: created });
  } catch (err) {
    next(err);
  }
});

// Director or self: get profile
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (req.user.role !== 'DIRECTOR' && req.user.id !== targetId) {
      throw new HttpError(403, 'You cannot access another intern\'s profile');
    }

    const user = await prisma.user.findUnique({
      where: { id: targetId },
      select: userSelect
    });
    if (!user) {
      throw new HttpError(404, 'User not found');
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// Director or self: update profile / account
router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const isDirector = req.user.role === 'DIRECTOR';
    if (!isDirector && req.user.id !== targetId) {
      throw new HttpError(403, 'You cannot edit another user\'s profile');
    }

    const data = updateUserSchema.parse(req.body);
    const updatePayload = {};

    if (data.name !== undefined) updatePayload.name = data.name.trim();
    if (data.phone !== undefined) updatePayload.phone = data.phone;
    if (data.bio !== undefined) updatePayload.bio = data.bio;

    if (isDirector) {
      if (data.designation !== undefined) updatePayload.designation = data.designation;
      if (data.reportingTo !== undefined) updatePayload.reportingTo = data.reportingTo;
      if (data.internshipDuration !== undefined) updatePayload.internshipDuration = data.internshipDuration;
      if (data.startDate !== undefined) updatePayload.startDate = data.startDate ? new Date(data.startDate) : null;
      if (data.isActive !== undefined) updatePayload.isActive = data.isActive;
      if (data.role !== undefined) updatePayload.role = data.role;
      if (data.password) {
        updatePayload.passwordHash = await bcrypt.hash(data.password, 12);
      }
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: updatePayload,
      select: userSelect
    });

    await logAudit({
      userId: req.user.id,
      action: 'USER_MANAGE',
      entityType: 'User',
      entityId: updated.id,
      summary: `Updated profile for ${updated.name}`
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Director: approve registered intern account
router.post('/:id/approve', authenticate, requireRole('DIRECTOR'), async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) {
      throw new HttpError(404, 'User not found');
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: {
        accountStatus: 'APPROVED',
        isActive: true
      },
      select: userSelect
    });

    await logAudit({
      userId: req.user.id,
      action: 'USER_MANAGE',
      entityType: 'User',
      entityId: updated.id,
      summary: `Approved intern registration for ${updated.name} (${updated.email})`
    });

    await createNotification({
      userId: updated.id,
      title: 'Account Approved',
      message: 'Your intern account has been approved by the Executive Director.',
      type: 'INFO',
      link: '/dashboard'
    });

    res.json({ user: updated, message: 'Account approved successfully' });
  } catch (err) {
    next(err);
  }
});

// Director: reject registered intern account
router.post('/:id/reject', authenticate, requireRole('DIRECTOR'), async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) {
      throw new HttpError(404, 'User not found');
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: {
        accountStatus: 'REJECTED',
        isActive: false
      },
      select: userSelect
    });

    await logAudit({
      userId: req.user.id,
      action: 'USER_MANAGE',
      entityType: 'User',
      entityId: updated.id,
      summary: `Rejected intern registration for ${updated.name} (${updated.email})`
    });

    res.json({ user: updated, message: 'Account registration rejected' });
  } catch (err) {
    next(err);
  }
});

export default router;
