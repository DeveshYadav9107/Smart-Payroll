import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';

export async function listHolidays({ year, type }) {
  const where = {};

  if (year) {
    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    where.date = { gte: start, lte: end };
  }

  if (type) {
    where.type = { equals: type, mode: 'insensitive' };
  }

  return prisma.holiday.findMany({
    where,
    orderBy: { date: 'asc' },
  });
}

export async function createHoliday(data) {
  return prisma.holiday.create({ data });
}

export async function updateHoliday(id, data) {
  const existing = await prisma.holiday.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Holiday not found.', 404);
  }

  return prisma.holiday.update({
    where: { id },
    data,
  });
}

export async function deleteHoliday(id) {
  const existing = await prisma.holiday.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Holiday not found.', 404);
  }

  await prisma.holiday.delete({ where: { id } });
  return { id };
}
