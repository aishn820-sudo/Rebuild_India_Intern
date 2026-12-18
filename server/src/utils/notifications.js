import prisma from './prisma.js';

export async function createNotification({ userId, title, message, type = 'INFO', link = null }) {
  try {
    return await prisma.notification.create({
      data: { userId, title, message, type, link }
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

export async function notifyDirectors({ title, message, type = 'INFO', link = null }) {
  try {
    const directors = await prisma.user.findMany({
      where: { role: 'DIRECTOR', isActive: true },
      select: { id: true }
    });
    if (directors.length === 0) return;
    await prisma.notification.createMany({
      data: directors.map((d) => ({
        userId: d.id,
        title,
        message,
        type,
        link
      }))
    });
  } catch (err) {
    console.error('Notify directors error:', err.message);
  }
}
