import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';

export async function listDepartments({ search, isActive }) {
  const where = {};

  if (isActive === 'true') where.isActive = true;
  if (isActive === 'false') where.isActive = false;

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { code: { contains: search, mode: 'insensitive' } },
      { headName: { contains: search, mode: 'insensitive' } },
    ];
  }

  return prisma.department.findMany({
    where,
    include: {
      _count: {
        select: { employees: true },
      },
    },
    orderBy: { name: 'asc' },
  });
}

export async function createDepartment(data) {
  return prisma.department.create({
    data,
    include: {
      _count: {
        select: { employees: true },
      },
    },
  });
}

export async function updateDepartment(id, data) {
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Department not found.', 404);
  }

  return prisma.department.update({
    where: { id },
    data,
    include: {
      _count: {
        select: { employees: true },
      },
    },
  });
}

export async function deleteDepartment(id) {
  const existing = await prisma.department.findUnique({
    where: { id },
    include: {
      _count: {
        select: { employees: true },
      },
    },
  });

  if (!existing) {
    throw new AppError('Department not found.', 404);
  }

  if (existing._count.employees > 0) {
    throw new AppError(
      `Cannot delete '${existing.name}': ${existing._count.employees} employee(s) are currently assigned. Please reassign them to another department first.`,
      409
    );
  }

  await prisma.department.delete({ where: { id } });
  return { id };
}
