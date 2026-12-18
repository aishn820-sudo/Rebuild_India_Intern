import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { getWeekBounds } from '../services/reportService.js';

const router = express.Router();

// Intern Dashboard (or Director viewing specific intern's dashboard via ?internId=)
router.get('/intern', authenticate, async (req, res, next) => {
  try {
    const targetInternId =
      req.user.role === 'DIRECTOR' && req.query.internId
        ? Number(req.query.internId)
        : req.user.id;

    const { start: weekStart, end: weekEnd } = getWeekBounds(new Date());

    const [
      responsibilities,
      totalActivities,
      completedActivities,
      activeProjects,
      deliverablesSubmitted,
      pendingReviews,
      recentActivities,
      ongoingProjects,
      weeklyActivities,
      weeklyDeliverables,
      weeklyProjectsUpdated,
      weeklyReviewsReceived
    ] = await Promise.all([
      prisma.responsibility.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.activity.count({ where: { internId: targetInternId } }),
      prisma.activity.count({ where: { internId: targetInternId, status: 'COMPLETED' } }),
      prisma.project.count({
        where: {
          status: { in: ['NOT_STARTED', 'IN_PROGRESS', 'UNDER_REVIEW'] },
          OR: [
            { createdById: targetInternId },
            { assignments: { some: { userId: targetInternId } } }
          ]
        }
      }),
      prisma.deliverable.count({
        where: { internId: targetInternId, submissionStatus: { not: 'NOT_SUBMITTED' } }
      }),
      prisma.deliverable.count({
        where: {
          internId: targetInternId,
          directorReviewStatus: { in: ['SUBMITTED', 'UNDER_REVIEW'] }
        }
      }),
      prisma.activity.findMany({
        where: { internId: targetInternId },
        include: {
          responsibility: { select: { id: true, name: true, color: true } },
          project: { select: { id: true, name: true } }
        },
        orderBy: [{ activityDate: 'desc' }, { createdAt: 'desc' }],
        take: 6
      }),
      prisma.project.findMany({
        where: {
          status: { in: ['NOT_STARTED', 'IN_PROGRESS', 'UNDER_REVIEW'] },
          OR: [
            { createdById: targetInternId },
            { assignments: { some: { userId: targetInternId } } }
          ]
        },
        include: {
          responsibility: { select: { id: true, name: true, color: true } }
        },
        orderBy: { updatedAt: 'desc' },
        take: 5
      }),
      prisma.activity.findMany({
        where: {
          internId: targetInternId,
          activityDate: { gte: weekStart, lte: weekEnd }
        },
        select: { status: true }
      }),
      prisma.deliverable.count({
        where: {
          internId: targetInternId,
          submissionStatus: { not: 'NOT_SUBMITTED' },
          updatedAt: { gte: weekStart, lte: weekEnd }
        }
      }),
      prisma.project.count({
        where: {
          updatedAt: { gte: weekStart, lte: weekEnd },
          OR: [
            { createdById: targetInternId },
            { assignments: { some: { userId: targetInternId } } }
          ]
        }
      }),
      prisma.review.count({
        where: {
          internId: targetInternId,
          createdAt: { gte: weekStart, lte: weekEnd }
        }
      })
    ]);

    const groupedByResponsibility = await prisma.activity.groupBy({
      by: ['responsibilityId'],
      where: { internId: targetInternId },
      _count: { id: true }
    });

    const countMap = new Map(groupedByResponsibility.map((g) => [g.responsibilityId, g._count.id]));
    const responsibilityDistribution = responsibilities.map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      count: countMap.get(r.id) || 0
    }));

    res.json({
      kpis: {
        totalActivities,
        completedActivities,
        activeProjects,
        deliverablesSubmitted,
        pendingReviews
      },
      responsibilityDistribution,
      recentActivities,
      activeProjects: ongoingProjects,
      weeklyOverview: {
        activitiesThisWeek: weeklyActivities.length,
        completedThisWeek: weeklyActivities.filter((a) => a.status === 'COMPLETED').length,
        deliverablesSubmitted: weeklyDeliverables,
        projectsUpdated: weeklyProjectsUpdated,
        reviewsReceived: weeklyReviewsReceived
      }
    });
  } catch (err) {
    next(err);
  }
});

// Director Overview Dashboard
router.get('/director', authenticate, requireRole('DIRECTOR'), async (_req, res, next) => {
  try {
    const [
      interns,
      totalActivities,
      completedDeliverables,
      activeProjects,
      pendingReviews,
      recentActivities,
      pendingDeliverablesList
    ] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'INTERN', accountStatus: 'APPROVED', isActive: true },
        select: {
          id: true,
          name: true,
          email: true,
          designation: true,
          updatedAt: true,
          activities: {
            select: { id: true, status: true, updatedAt: true }
          },
          projectAssignments: {
            select: { projectId: true }
          },
          createdProjects: {
            select: { id: true }
          },
          deliverables: {
            select: { id: true, directorReviewStatus: true, updatedAt: true }
          }
        },
        orderBy: { name: 'asc' }
      }),
      prisma.activity.count(),
      prisma.deliverable.count({ where: { directorReviewStatus: 'APPROVED' } }),
      prisma.project.count({ where: { status: { in: ['NOT_STARTED', 'IN_PROGRESS', 'UNDER_REVIEW'] } } }),
      prisma.deliverable.count({ where: { directorReviewStatus: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
      prisma.activity.findMany({
        include: {
          intern: { select: { id: true, name: true, designation: true } },
          responsibility: { select: { id: true, name: true, color: true } },
          project: { select: { id: true, name: true } }
        },
        orderBy: [{ activityDate: 'desc' }, { createdAt: 'desc' }],
        take: 10
      }),
      prisma.deliverable.findMany({
        where: { directorReviewStatus: { in: ['SUBMITTED', 'UNDER_REVIEW'] } },
        include: {
          intern: { select: { id: true, name: true } },
          responsibility: { select: { id: true, name: true } },
          project: { select: { id: true, name: true } }
        },
        orderBy: { updatedAt: 'desc' },
        take: 8
      })
    ]);

    const internPerformance = interns.map((intern) => {
      const projectIds = new Set([
        ...intern.projectAssignments.map((pa) => pa.projectId),
        ...intern.createdProjects.map((p) => p.id)
      ]);
      const lastActivityUpdate = intern.activities.reduce((max, a) => {
        const t = new Date(a.updatedAt).getTime();
        return t > max ? t : max;
      }, 0);
      const lastUpdated = lastActivityUpdate
        ? new Date(lastActivityUpdate)
        : intern.updatedAt;

      return {
        id: intern.id,
        name: intern.name,
        email: intern.email,
        designation: intern.designation,
        totalActivities: intern.activities.length,
        completedActivities: intern.activities.filter((a) => a.status === 'COMPLETED').length,
        projectsCount: projectIds.size,
        deliverablesCount: intern.deliverables.length,
        pendingReviews: intern.deliverables.filter((d) =>
          ['SUBMITTED', 'UNDER_REVIEW'].includes(d.directorReviewStatus)
        ).length,
        lastUpdated
      };
    });

    res.json({
      kpis: {
        totalInterns: interns.length,
        totalActivities,
        completedDeliverables,
        activeProjects,
        pendingReviews
      },
      internPerformance,
      recentActivities,
      pendingDeliverables: pendingDeliverablesList
    });
  } catch (err) {
    next(err);
  }
});

export default router;
