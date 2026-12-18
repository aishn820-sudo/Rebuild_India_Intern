import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const OFFICIAL_RESPONSIBILITIES = [
  {
    code: 'TECH_DIGITAL_DEV',
    name: 'Technology & Digital Development',
    description:
      'Developing and supporting websites, applications, digital platforms, AI/ML tools, and internal digital transformation initiatives.',
    bulletPoints: JSON.stringify([
      'Developing and supporting websites, applications, digital platforms and technology solutions.',
      'Exploring and implementing AI/ML tools, automation and emerging technologies.',
      'Supporting internal technology development and digital transformation initiatives.'
    ]),
    color: '#0F2942',
    sortOrder: 1
  },
  {
    code: 'DIGITAL_OUTREACH_CSR',
    name: 'Digital Outreach & CSR Partnerships',
    description:
      'Supporting LinkedIn marketing, digital presence, CSR partner research, outreach, and communication materials.',
    bulletPoints: JSON.stringify([
      'Supporting LinkedIn marketing and the Foundation\'s digital presence.',
      'Researching potential CSR partners, organisations and funding opportunities.',
      'Identifying prospective partners and supporting outreach and follow-up communication.',
      'Assisting in preparing presentations, proposals and digital communication materials.'
    ]),
    color: '#E67E22',
    sortOrder: 2
  },
  {
    code: 'PROGRAMME_DEV_SUPPORT',
    name: 'Programme Development & Support',
    description:
      'Supporting Foundation initiatives including SIRI, ARISE and RIMA with digital tools, research, planning, and documentation.',
    bulletPoints: JSON.stringify([
      'Supporting the Foundation\'s initiatives, including SIRI, ARISE and RIMA.',
      'Developing digital tools, programme resources and innovative solutions.',
      'Assisting with research, planning, documentation and programme implementation.'
    ]),
    color: '#138808',
    sortOrder: 3
  },
  {
    code: 'EDUCATIONAL_CONTENT',
    name: 'Educational Content & Learning Innovation',
    description:
      'Developing digital learning content for Classes 8 to 12 and exploring AI-assisted learning methods.',
    bulletPoints: JSON.stringify([
      'Developing educational and digital learning content for students from Classes 8 to 12.',
      'Exploring technology-enabled and AI-assisted learning methods.',
      'Supporting the creation of engaging learning resources and educational experiences.'
    ]),
    color: '#2B6CB0',
    sortOrder: 4
  },
  {
    code: 'RESEARCH_SPECIAL_PROJECTS',
    name: 'Research, Special Projects & Organisational Support',
    description:
      'Researching new ideas, developing prototypes, supporting events, documentation, reporting, and special assignments.',
    bulletPoints: JSON.stringify([
      'Researching new ideas, opportunities and innovative solutions for the Foundation.',
      'Developing prototypes and supporting the execution of new initiatives.',
      'Assisting with events, documentation, reporting and other organisational assignments.',
      'Taking up additional responsibilities as assigned by the Foundation.'
    ]),
    color: '#6B46C1',
    sortOrder: 5
  }
];

async function main() {
  console.log('Seeding official Rebuild India Foundation internship responsibilities...');
  for (const item of OFFICIAL_RESPONSIBILITIES) {
    await prisma.responsibility.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        description: item.description,
        bulletPoints: item.bulletPoints,
        color: item.color,
        sortOrder: item.sortOrder
      },
      create: item
    });
  }
  console.log('Seeded 5 official responsibilities successfully.');
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
