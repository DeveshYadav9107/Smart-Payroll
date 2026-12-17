import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { deleteObject, uploadBuffer } from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { hashPassword } from '../../utils/hash.js';
import { assertIdentifiersGloballyUnique } from '../../utils/identifierCheck.js';
import { generateNextNumber } from '../../utils/numberSeries.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';

const STAFF_PHOTO_MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export const EMPLOYEE_SAFE_SELECT = {
  id: true,
  staffId: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  authRole: true,
  employeeRole: true,
  departmentId: true,
  designation: true,
  dateOfJoining: true,
  gender: true,
  dateOfBirth: true,
  address: true,
  emergencyContact: true,
  bankName: true,
  bankAccountNo: true,
  ifscCode: true,
  panNumber: true,
  baseSalary: true,
  hra: true,
  allowances: true,
  pfDeduction: true,
  taxDeduction: true,
  photoKey: true,
  isVerified: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  department: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
};

function serializeEmployee(emp) {
  if (!emp) return null;
  const baseSalary = Number(emp.baseSalary || 0);
  const hra = Number(emp.hra || 0);
  const allowances = Number(emp.allowances || 0);
  const pfDeduction = Number(emp.pfDeduction || 0);
  const taxDeduction = Number(emp.taxDeduction || 0);
  const grossSalary = baseSalary + hra + allowances;
  const netSalary = Math.max(0, grossSalary - pfDeduction - taxDeduction);

  return {
    ...emp,
    baseSalary,
    hra,
    allowances,
    pfDeduction,
    taxDeduction,
    grossSalary,
    netSalary,
  };
}

export async function listEmployees({
  page = 1,
  limit = 10,
  search,
  departmentId,
  employeeRole,
  isActive,
}) {
  const where = {};

  if (departmentId) where.departmentId = departmentId;
  if (employeeRole) where.employeeRole = employeeRole;
  if (isActive === 'true') where.isActive = true;
  if (isActive === 'false') where.isActive = false;

  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { staffId: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [rows, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      select: EMPLOYEE_SAFE_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.employee.count({ where }),
  ]);

  const withPhotos = await Promise.all(
    rows.map(async (emp) => ({
      ...serializeEmployee(emp),
      photoUrl: await signOptionalObjectUrl(emp.photoKey, 300),
    }))
  );

  return {
    employees: withPhotos,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getEmployeeById(id) {
  const employee = await prisma.employee.findUnique({
    where: { id },
    select: EMPLOYEE_SAFE_SELECT,
  });

  if (!employee) {
    throw new AppError('Employee not found.', 404);
  }

  return {
    ...serializeEmployee(employee),
    photoUrl: await signOptionalObjectUrl(employee.photoKey, 300),
  };
}

export async function uploadEmployeePhoto(employeeId, file) {
  if (!file) {
    throw new AppError('Please attach a PNG, JPEG, or WEBP photo (max 3 MB).', 400);
  }

  const ext = STAFF_PHOTO_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported photo format. Allowed types: PNG, JPEG, WEBP.', 400);
  }

  const existing = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, photoKey: true },
  });
  if (!existing) {
    throw new AppError('Employee not found.', 404);
  }

  const newKey = `staff-photos/${employeeId}/${crypto.randomUUID()}.${ext}`;
  await uploadBuffer({
    buffer: file.buffer,
    key: newKey,
    contentType: file.mimetype,
    metadata: { employeeId, originalName: file.originalname || 'staff-photo' },
  });

  const updated = await prisma.employee.update({
    where: { id: employeeId },
    data: { photoKey: newKey },
    select: EMPLOYEE_SAFE_SELECT,
  });

  if (existing.photoKey && existing.photoKey !== newKey) {
    try {
      await deleteObject(existing.photoKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old Staff Photo]', err.message);
    }
  }

  return {
    ...serializeEmployee(updated),
    photoUrl: await signOptionalObjectUrl(updated.photoKey, 300),
  };
}

export async function createEmployee(payload) {
  const { password, staffId, departmentId, ...rest } = payload;

  const department = await prisma.department.findUnique({
    where: { id: departmentId },
  });
  if (!department) {
    throw new AppError('Selected department does not exist.', 400);
  }

  const passwordHash = await hashPassword(password);

  const created = await prisma.$transaction(async (tx) => {
    let resolvedStaffId = staffId;

    if (!resolvedStaffId) {
      resolvedStaffId = await generateNextNumber(tx, 'STAFF', {
        fallback: {
          prefix: 'STF-',
          currentNumber: 1000,
          paddingLength: 4,
        },
      });
    }

    await assertIdentifiersGloballyUnique(tx, [rest.email, resolvedStaffId]);

    return tx.employee.create({
      data: {
        ...rest,
        staffId: resolvedStaffId,
        departmentId,
        passwordHash,
        authRole: 'STAFF',
        isVerified: true,
        isActive: true,
      },
      select: EMPLOYEE_SAFE_SELECT,
    });
  });

  return serializeEmployee(created);
}

export async function updateEmployee(id, payload) {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Employee not found.', 404);
  }

  const department = await prisma.department.findUnique({
    where: { id: payload.departmentId },
  });
  if (!department) {
    throw new AppError('Selected department does not exist.', 400);
  }

  const { staffId, ...rest } = payload;

  await assertIdentifiersGloballyUnique(
    prisma,
    [rest.email, staffId].filter(Boolean),
    { excludeRole: 'STAFF', excludeId: id }
  );

  const updated = await prisma.employee.update({
    where: { id },
    data: {
      ...rest,
      ...(staffId ? { staffId } : {}),
    },
    select: EMPLOYEE_SAFE_SELECT,
  });

  return serializeEmployee(updated);
}

export async function toggleEmployeeStatus(id, isActive) {
  const existing = await prisma.employee.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Employee not found.', 404);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const emp = await tx.employee.update({
      where: { id },
      data: { isActive },
      select: EMPLOYEE_SAFE_SELECT,
    });

    if (!isActive) {
      await tx.refreshToken.updateMany({
        where: {
          userId: id,
          userRole: 'STAFF',
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    return emp;
  });

  return serializeEmployee(updated);
}

export async function deleteEmployee(id) {
  const existing = await prisma.employee.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          attendances: true,
          attendanceCorrections: true,
          leaves: true,
          payrolls: true,
          documents: true,
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Employee not found.', 404);
  }

  const counts = existing._count;
  const totalLinked =
    counts.attendances +
    counts.attendanceCorrections +
    counts.leaves +
    counts.payrolls +
    counts.documents;

  if (totalLinked > 0) {
    throw new AppError(
      'Cannot delete employee with linked attendance, leave, payroll, or document records. Please deactivate the account instead.',
      409
    );
  }

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({
      where: { userId: id, userRole: 'STAFF' },
    }),
    prisma.employee.delete({ where: { id } }),
  ]);

  return { id };
}
