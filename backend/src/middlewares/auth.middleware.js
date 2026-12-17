import { prisma } from '../config/prisma.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from './error.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies Bearer JWT, confirms user exists and is active in PostgreSQL,
 * and attaches req.user = { id, role, email }.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Missing Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required. Empty token.', 401);
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token has expired.', 401);
    }
    throw new AppError('Invalid access token.', 401);
  }

  const { sub: userId, role } = decoded || {};
  if (!userId || !role) {
    throw new AppError('Invalid token payload.', 401);
  }

  let activeUser = null;

  if (role === 'ADMIN') {
    activeUser = await prisma.admin.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isActive: true },
    });
  } else if (role === 'STAFF') {
    const staff = await prisma.employee.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isActive: true, isVerified: true },
    });
    if (staff && !staff.isVerified) {
      throw new AppError('Staff account is not verified.', 401);
    }
    activeUser = staff;
  } else if (role === 'STUDENT') {
    activeUser = await prisma.student.findUnique({
      where: { id: userId },
      select: { id: true, email: true, isActive: true },
    });
  } else {
    throw new AppError('Invalid user role in token.', 401);
  }

  if (!activeUser || !activeUser.isActive) {
    throw new AppError('User account not found or deactivated.', 401);
  }

  req.user = {
    id: activeUser.id,
    role,
    email: activeUser.email,
  };

  next();
});
