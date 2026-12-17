import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { roundMoney, toUtcDateOnly } from '../../utils/date.js';
import { recalculateStudentUnpaidFees } from '../../utils/feeScholarship.js';

export async function listAdminSchemes() {
  return prisma.scholarshipScheme.findMany({
    include: {
      _count: {
        select: { awards: true },
      },
    },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createAdminScheme(data) {
  return prisma.scholarshipScheme.create({
    data: {
      ...data,
      code: data.code.toUpperCase(),
      testDate: data.testDate ? toUtcDateOnly(data.testDate) : null,
      registrationDeadline: data.registrationDeadline
        ? toUtcDateOnly(data.registrationDeadline)
        : null,
      maxDiscountValue: roundMoney(data.maxDiscountValue),
    },
  });
}

export async function updateAdminScheme(id, data) {
  const existing = await prisma.scholarshipScheme.findUnique({ where: { id } });
  if (!existing) throw new AppError('Scholarship scheme not found.', 404);

  return prisma.scholarshipScheme.update({
    where: { id },
    data: {
      ...data,
      code: data.code.toUpperCase(),
      testDate: data.testDate ? toUtcDateOnly(data.testDate) : null,
      registrationDeadline: data.registrationDeadline
        ? toUtcDateOnly(data.registrationDeadline)
        : null,
      maxDiscountValue: roundMoney(data.maxDiscountValue),
    },
  });
}

export async function deleteAdminScheme(id) {
  const existing = await prisma.scholarshipScheme.findUnique({ where: { id } });
  if (!existing) throw new AppError('Scholarship scheme not found.', 404);

  const awardedCount = await prisma.studentScholarship.count({
    where: { schemeId: id, applicationStatus: 'AWARDED' },
  });
  if (awardedCount > 0) {
    throw new AppError(
      'Cannot delete a scheme that already has awarded student scholarships. Deactivate it instead.',
      409
    );
  }

  await prisma.scholarshipScheme.delete({ where: { id } });
  return { id };
}

export async function listAdminAwards({ schemeId, applicationStatus, search }) {
  const where = {};
  if (schemeId) where.schemeId = schemeId;
  if (applicationStatus) where.applicationStatus = applicationStatus;

  if (search) {
    where.student = {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { rollNumber: { contains: search, mode: 'insensitive' } },
        { studentCode: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  return prisma.studentScholarship.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          studentCode: true,
          rollNumber: true,
          firstName: true,
          lastName: true,
          className: true,
          section: true,
          email: true,
        },
      },
      scheme: {
        select: {
          id: true,
          code: true,
          title: true,
          discountType: true,
          maxDiscountValue: true,
          applicableFeeCategory: true,
        },
      },
    },
    orderBy: [{ updatedAt: 'desc' }],
  });
}

export async function awardScholarshipDirect(adminId, payload) {
  return prisma.$transaction(async (tx) => {
    const [student, scheme] = await Promise.all([
      tx.student.findUnique({ where: { id: payload.studentId } }),
      tx.scholarshipScheme.findUnique({ where: { id: payload.schemeId } }),
    ]);

    if (!student) throw new AppError('Student not found.', 404);
    if (!scheme) throw new AppError('Scholarship scheme not found.', 404);

    const discountValue = roundMoney(payload.discountValue);

    const award = await tx.studentScholarship.upsert({
      where: {
        studentId_schemeId: {
          studentId: student.id,
          schemeId: scheme.id,
        },
      },
      update: {
        applicationStatus: 'AWARDED',
        testScore: payload.testScore ?? null,
        maxScore: payload.maxScore ?? null,
        discountType: payload.discountType,
        discountValue,
        remarks: payload.remarks ?? null,
        awardedByAdminId: adminId,
        awardedAt: new Date(),
      },
      create: {
        studentId: student.id,
        schemeId: scheme.id,
        applicationStatus: 'AWARDED',
        testScore: payload.testScore ?? null,
        maxScore: payload.maxScore ?? null,
        discountType: payload.discountType,
        discountValue,
        remarks: payload.remarks ?? null,
        awardedByAdminId: adminId,
        awardedAt: new Date(),
      },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            rollNumber: true,
            firstName: true,
            lastName: true,
            className: true,
            section: true,
          },
        },
        scheme: true,
      },
    });

    const recalculatedFeesCount = await recalculateStudentUnpaidFees(tx, student.id);

    return { award, recalculatedFeesCount };
  });
}

export async function reviewStudentScholarship(awardId, adminId, payload) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.studentScholarship.findUnique({
      where: { id: awardId },
      include: { scheme: true },
    });
    if (!existing) throw new AppError('Scholarship application not found.', 404);

    const isAwarded = payload.applicationStatus === 'AWARDED';
    const nextDiscountType = payload.discountType || existing.discountType || existing.scheme.discountType;
    const nextDiscountValue =
      payload.applicationStatus === 'REJECTED'
        ? 0
        : payload.discountValue !== undefined
          ? roundMoney(payload.discountValue)
          : roundMoney(existing.discountValue);

    if (isAwarded && nextDiscountValue <= 0) {
      throw new AppError('Discount value must be greater than zero when awarding scholarship.', 400);
    }

    const updated = await tx.studentScholarship.update({
      where: { id: awardId },
      data: {
        applicationStatus: payload.applicationStatus,
        testScore: payload.testScore !== undefined ? payload.testScore : existing.testScore,
        maxScore: payload.maxScore !== undefined ? payload.maxScore : existing.maxScore,
        discountType: nextDiscountType,
        discountValue: nextDiscountValue,
        remarks: payload.remarks !== undefined ? payload.remarks : existing.remarks,
        awardedByAdminId: isAwarded ? adminId : existing.awardedByAdminId,
        awardedAt: isAwarded ? new Date() : existing.awardedAt,
      },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            rollNumber: true,
            firstName: true,
            lastName: true,
            className: true,
            section: true,
          },
        },
        scheme: true,
      },
    });

    const recalculatedFeesCount = await recalculateStudentUnpaidFees(tx, existing.studentId);

    return { award: updated, recalculatedFeesCount };
  });
}

// ============================================================================
// STUDENT SCHOLARSHIP PORTAL
// ============================================================================

export async function getStudentScholarshipsOverview(studentId) {
  const [schemes, myScholarships, feeSums] = await Promise.all([
    prisma.scholarshipScheme.findMany({
      where: { isActive: true },
      orderBy: [{ testDate: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.studentScholarship.findMany({
      where: { studentId },
      include: {
        scheme: true,
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.feeRecord.aggregate({
      where: { studentId },
      _sum: { scholarshipDiscount: true },
    }),
  ]);

  return {
    schemes,
    myScholarships,
    totalScholarshipSaved: roundMoney(feeSums._sum.scholarshipDiscount || 0),
  };
}

export async function applyStudentScholarship(studentId, schemeId) {
  const scheme = await prisma.scholarshipScheme.findUnique({ where: { id: schemeId } });
  if (!scheme || !scheme.isActive) {
    throw new AppError('Selected scholarship scheme is not active or does not exist.', 404);
  }

  const existing = await prisma.studentScholarship.findUnique({
    where: {
      studentId_schemeId: { studentId, schemeId },
    },
  });

  if (existing) {
    throw new AppError('You have already applied for or received this scholarship.', 409);
  }

  return prisma.studentScholarship.create({
    data: {
      studentId,
      schemeId,
      applicationStatus: 'APPLIED',
      discountType: scheme.discountType,
      discountValue: 0,
    },
    include: { scheme: true },
  });
}
