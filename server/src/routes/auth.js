import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import { authenticate, getOrCreateDefaultIntern } from '../middleware/auth.js';
import { loginSchema, changePasswordSchema, registerSchema } from '../validators/schemas.js';
import { logAudit } from '../utils/audit.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const normalizedEmail = data.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new HttpError(409, 'An account with this email address is already registered');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    // Always force role = INTERN and immediately approve & activate account
    const created = await prisma.user.create({
      data: {
        name: data.fullName.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'INTERN',
        accountStatus: 'APPROVED',
        isActive: true,
        college: data.college.trim(),
        designation: data.designation.trim(),
        startDate: new Date(data.internshipStartDate),
        phone: data.phone ? data.phone.trim() : null,
        reportingTo: 'Bharath GC, Executive Director',
        internshipDuration: '1 year'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        accountStatus: true,
        college: true,
        designation: true,
        startDate: true,
        phone: true,
        createdAt: true
      }
    });

    await logAudit({
      userId: created.id,
      action: 'CREATE',
      entityType: 'User',
      entityId: created.id,
      summary: `Intern registered: ${created.name} (${created.email})`
    });

    res.status(201).json({
      message: 'Registration successful! You can now sign in.',
      user: created
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      throw new HttpError(401, 'Invalid email or password');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new HttpError(401, 'Invalid email or password');
    }

    if (user.accountStatus === 'PENDING_APPROVAL') {
      throw new HttpError(403, 'Your registration has been received and is awaiting administrator approval.');
    }

    if (user.accountStatus === 'REJECTED') {
      throw new HttpError(403, 'Your registration was not approved. Please contact the Foundation Administrator.');
    }

    if (!user.isActive) {
      throw new HttpError(403, 'Your account is currently inactive. Please contact the Foundation Administrator.');
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '12h' }
    );

    await logAudit({
      userId: user.id,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      summary: `${user.name} (${user.role}) logged in`
    });

    const { passwordHash: _pw, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

router.get('/showcase', async (_req, res, next) => {
  try {
    const intern = await getOrCreateDefaultIntern();
    const [responsibilities, totalActivities, completedActivities, activeProjects, deliverablesSubmitted] =
      await Promise.all([
        prisma.responsibility.findMany({ orderBy: { sortOrder: 'asc' } }),
        prisma.activity.count({ where: { internId: intern.id } }),
        prisma.activity.count({ where: { internId: intern.id, status: 'COMPLETED' } }),
        prisma.project.count({
          where: {
            status: { in: ['NOT_STARTED', 'IN_PROGRESS', 'UNDER_REVIEW'] },
            OR: [{ createdById: intern.id }, { assignments: { some: { userId: intern.id } } }]
          }
        }),
        prisma.deliverable.count({
          where: { internId: intern.id, submissionStatus: { not: 'NOT_SUBMITTED' } }
        })
      ]);

    res.json({
      intern,
      responsibilities,
      stats: {
        totalActivities,
        completedActivities,
        activeProjects,
        deliverablesSubmitted
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new HttpError(400, 'Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash }
    });

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE',
      entityType: 'User',
      entityId: req.user.id,
      summary: `${req.user.name} changed their password`
    });

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
