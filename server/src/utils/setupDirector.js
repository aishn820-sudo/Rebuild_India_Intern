import 'dotenv/config';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function setupDirector() {
  const email = (process.env.DIRECTOR_EMAIL || process.argv[2] || 'director@rebuildindia.org').trim().toLowerCase();
  const name = (process.env.DIRECTOR_NAME || process.argv[3] || 'Bharath GC').trim();
  const designation = (process.env.DIRECTOR_DESIGNATION || 'Executive Director').trim();
  let password = process.env.DIRECTOR_PASSWORD || process.argv[4];
  let generated = false;

  if (!password) {
    password = crypto.randomBytes(12).toString('base64url');
    generated = true;
  }

  if (password.length < 8) {
    console.error('Error: Password must be at least 8 characters.');
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        name,
        role: 'DIRECTOR',
        designation,
        reportingTo: 'Rebuild India Foundation Board',
        isActive: true,
        passwordHash
      }
    });
    console.log(`Updated Director account: ${email}`);
  } else {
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
    console.log(`Created Director account: ${email}`);
  }

  if (generated) {
    console.log('Generated one-time password (store securely and change after login):', password);
  }
}

setupDirector()
  .catch((err) => {
    console.error('Director setup failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
