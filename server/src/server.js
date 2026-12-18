import 'dotenv/config';
import { createApp } from './app.js';
import prisma from './utils/prisma.js';
import { bootstrapDirector } from './utils/bootstrapDirector.js';

const PORT = Number(process.env.PORT || 5000);
const app = createApp();

let server;

async function start() {
  await bootstrapDirector();
  server = app.listen(PORT, () => {
    console.log(`RIF WorkSpace server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

async function shutdown() {
  console.log('Shutting down RIF WorkSpace server...');
  if (server) {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  } else {
    await prisma.$disconnect();
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
