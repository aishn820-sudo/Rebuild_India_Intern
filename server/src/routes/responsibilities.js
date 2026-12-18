import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, async (_req, res, next) => {
  try {
    const responsibilities = await prisma.responsibility.findMany({
      orderBy: { sortOrder: 'asc' }
    });
    res.json({ responsibilities });
  } catch (err) {
    next(err);
  }
});

export default router;
