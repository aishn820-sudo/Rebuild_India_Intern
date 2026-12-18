import prisma from '../utils/prisma.js';

export function getWeekBounds(referenceDate = new Date()) {
  const date = new Date(referenceDate);
  const day = date.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(date);
  start.setDate(date.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export function getMonthBounds(year, month) {
  const now = new Date();
  const y = Number(year || now.getFullYear());
  const m = Number(month || now.getMonth() + 1); // 1-12
  const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
  const end = new Date(y, m, 0, 23, 59, 59, 999);
  return { start, end, year: y, month: m };
}

export async function generateReportData({
  startDate,
  endDate,
  internId = null,
  responsibilityId = null,
  projectId = null,
  status = null
}) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const activityWhere = {
    activityDate: { gte: start, lte: end },
    ...(internId ? { internId: Number(internId) } : {}),
    ...(responsibilityId ? { responsibilityId: Number(responsibilityId) } : {}),
    ...(projectId ? { projectId: Number(projectId) } : {}),
    ...(status ? { status } : {})
  };

  const deliverableWhere = {
    createdAt: { gte: start, lte: end },
    ...(internId ? { internId: Number(internId) } : {}),
    ...(responsibilityId ? { responsibilityId: Number(responsibilityId) } : {}),
    ...(projectId ? { projectId: Number(projectId) } : {})
  };

  const projectWhere = {
    updatedAt: { gte: start, lte: end },
    ...(responsibilityId ? { responsibilityId: Number(responsibilityId) } : {}),
    ...(projectId ? { id: Number(projectId) } : {}),
    ...(internId
      ? {
          OR: [
            { createdById: Number(internId) },
            { assignments: { some: { userId: Number(internId) } } }
          ]
        }
      : {})
  };

  const [responsibilities, activities, deliverables, projectsUpdated, reviews] = await Promise.all([
    prisma.responsibility.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.activity.findMany({
      where: activityWhere,
      include: {
        intern: { select: { id: true, name: true, designation: true } },
        responsibility: { select: { id: true, name: true, code: true, color: true } },
        project: { select: { id: true, name: true, status: true, progressPercentage: true } }
      },
      orderBy: { activityDate: 'desc' }
    }),
    prisma.deliverable.findMany({
      where: deliverableWhere,
      include: {
        intern: { select: { id: true, name: true } },
        responsibility: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.project.findMany({
      where: projectWhere,
      include: {
        responsibility: { select: { id: true, name: true } }
      },
      orderBy: { updatedAt: 'desc' }
    }),
    prisma.review.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        ...(internId ? { internId: Number(internId) } : {})
      },
      include: {
        reviewer: { select: { id: true, name: true, designation: true } },
        deliverable: { select: { id: true, title: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
  ]);

  const totalActivities = activities.length;
  const completedActivities = activities.filter((a) => a.status === 'COMPLETED').length;
  const inProgressActivities = activities.filter((a) => a.status === 'IN_PROGRESS').length;
  const pendingActivities = activities.filter((a) => a.status === 'PENDING').length;
  const totalTimeHours = Number(
    activities.reduce((sum, a) => sum + (a.timeSpentHours || 0), 0).toFixed(2)
  );
  const deliverablesSubmitted = deliverables.filter(
    (d) => d.submissionStatus !== 'NOT_SUBMITTED'
  ).length;
  const deliverablesApproved = deliverables.filter(
    (d) => d.directorReviewStatus === 'APPROVED'
  ).length;

  const responsibilityDistribution = responsibilities.map((r) => {
    const matching = activities.filter((a) => a.responsibilityId === r.id);
    const hours = Number(matching.reduce((s, a) => s + (a.timeSpentHours || 0), 0).toFixed(2));
    return {
      responsibilityId: r.id,
      name: r.name,
      color: r.color,
      count: matching.length,
      completed: matching.filter((a) => a.status === 'COMPLETED').length,
      hours
    };
  });

  // Daily trend for charts
  const trendMap = new Map();
  for (const a of activities) {
    const dayKey = a.activityDate.toISOString().slice(0, 10);
    if (!trendMap.has(dayKey)) {
      trendMap.set(dayKey, { date: dayKey, activities: 0, completed: 0, hours: 0 });
    }
    const entry = trendMap.get(dayKey);
    entry.activities += 1;
    if (a.status === 'COMPLETED') entry.completed += 1;
    entry.hours = Number((entry.hours + (a.timeSpentHours || 0)).toFixed(2));
  }
  const dailyTrend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  const keyAchievements = activities
    .filter((a) => a.status === 'COMPLETED')
    .slice(0, 10)
    .map((a) => ({
      id: a.id,
      date: a.activityDate,
      taskTitle: a.taskTitle,
      deliverableOutput: a.deliverableOutput,
      responsibility: a.responsibility.name
    }));

  const challenges = activities
    .filter((a) => a.challengesFaced && a.challengesFaced.trim().length > 0)
    .map((a) => ({
      id: a.id,
      date: a.activityDate,
      taskTitle: a.taskTitle,
      challenge: a.challengesFaced
    }));

  const nextPriorities = activities
    .filter((a) => a.nextSteps && a.nextSteps.trim().length > 0)
    .map((a) => ({
      id: a.id,
      date: a.activityDate,
      taskTitle: a.taskTitle,
      nextStep: a.nextSteps
    }));

  return {
    period: {
      startDate: start.toISOString(),
      endDate: end.toISOString()
    },
    summary: {
      totalActivities,
      completedActivities,
      inProgressActivities,
      pendingActivities,
      totalTimeHours,
      deliverablesSubmitted,
      deliverablesApproved,
      projectsUpdatedCount: projectsUpdated.length,
      completedProjectsCount: projectsUpdated.filter((p) => p.status === 'COMPLETED').length
    },
    responsibilityDistribution,
    dailyTrend,
    keyAchievements,
    challenges,
    nextPriorities,
    activities,
    deliverables,
    projectsUpdated,
    reviews
  };
}
