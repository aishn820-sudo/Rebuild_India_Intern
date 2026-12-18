import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  accountStatus: true,
  college: true,
  designation: true,
  reportingTo: true,
  internshipDuration: true,
  startDate: true,
  phone: true,
  bio: true,
  isActive: true,
  createdAt: true,
  updatedAt: true
};

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : req.query.token;

    if (!token) {
      // Direct workspace mode: resolve default intern profile when no token is provided
      const defaultUser =
        (await prisma.user.findUnique({
          where: { email: 'nsnaishwaryabtech24@rvu.edu.in' },
          select: USER_SELECT
        })) ||
        (await prisma.user.findFirst({
          where: { role: 'INTERN', isActive: true, accountStatus: 'APPROVED' },
          orderBy: { id: 'asc' },
          select: USER_SELECT
        }));

      if (!defaultUser) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      req.user = defaultUser;
      return next();
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const decoded = jwt.verify(token, secret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: USER_SELECT
    });

    if (!user || user.accountStatus !== 'APPROVED' || !user.isActive) {
      return res.status(401).json({ error: 'Account is not approved, inactive, or not found' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action' });
    }
    next();
  };
}
