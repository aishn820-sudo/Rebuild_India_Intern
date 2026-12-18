import bcrypt from 'bcryptjs';
import prisma from './prisma.js';

/**
 * Creates the initial Executive Director account on startup ONLY if:
 * 1) No DIRECTOR account exists in SQLite yet, and
 * 2) INITIAL_DIRECTOR_EMAIL and INITIAL_DIRECTOR_PASSWORD are set in environment variables.
 * Never logs passwords to stdout/stderr.
 */
export async function bootstrapDirector() {
  const directorCount = await prisma.user.count({ where: { role: 'DIRECTOR' } });
  if (directorCount > 0) {
    return;
  }

  const email = process.env.INITIAL_DIRECTOR_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_DIRECTOR_PASSWORD;
  const name = (process.env.INITIAL_DIRECTOR_NAME || 'Bharath GC').trim();
  const designation = (process.env.INITIAL_DIRECTOR_DESIGNATION || 'Executive Director').trim();

  if (!email || !password) {
    return;
  }

  if (password.length < 8) {
    console.warn('INITIAL_DIRECTOR_PASSWORD is shorter than 8 characters; skipping bootstrap.');
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'DIRECTOR',
      designation,
      reportingTo: 'Rebuild India Foundation Board',
      internshipDuration: 'Permanent',
      isActive: true
    }
  });

  console.log(`Initial Director account bootstrapped for ${email}`);
}
