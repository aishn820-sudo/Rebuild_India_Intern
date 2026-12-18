import prisma from './prisma.js';

export async function logAudit({ userId = null, action, entityType, entityId = null, summary, metadata = null }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        summary,
        metadata: metadata ? JSON.stringify(metadata) : null
      }
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}
