import prisma from '../utils/prisma.js';

/**
 * Recalculates project progress from actual linked activities and deliverables
 * unless manualProgressOverride is enabled.
 */
export async function recalculateProjectProgress(projectId) {
  if (!projectId) return null;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      activities: { select: { status: true } },
      deliverables: { select: { submissionStatus: true, directorReviewStatus: true } }
    }
  });

  if (!project || project.manualProgressOverride) {
    return project;
  }

  const totalItems = project.activities.length + project.deliverables.length;
  if (totalItems === 0) {
    return project;
  }

  let score = 0;
  for (const act of project.activities) {
    if (act.status === 'COMPLETED') score += 1;
    else if (act.status === 'IN_PROGRESS') score += 0.5;
  }

  for (const deliv of project.deliverables) {
    if (deliv.directorReviewStatus === 'APPROVED') score += 1;
    else if (['SUBMITTED', 'UNDER_REVIEW'].includes(deliv.submissionStatus)) score += 0.7;
    else if (deliv.directorReviewStatus === 'CHANGES_REQUESTED') score += 0.5;
  }

  const progressPercentage = Math.min(100, Math.round((score / totalItems) * 100));

  return prisma.project.update({
    where: { id: projectId },
    data: { progressPercentage }
  });
}
