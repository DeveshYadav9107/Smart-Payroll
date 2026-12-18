import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { deleteObject, uploadBuffer } from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { roundMoney, toUtcDateOnly } from '../../utils/date.js';
import { recalculateStudentUnpaidFees } from '../../utils/feeScholarship.js';
import {
  getActivePaymentConfigForStudent,
  signOptionalObjectUrl,
} from '../payments/payment.service.js';

const PROOF_MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

const ADMIN_AWARD_INCLUDE = {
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
      phone: true,
      guardianName: true,
      guardianPhone: true,
    },
  },
  scheme: {
    select: {
      id: true,
      code: true,
      title: true,
      discountType: true,
      maxDiscountValue: true,
      applicationFee: true,
      applicableFeeCategory: true,
    },
  },
};

async function serializeAwardWithProof(row) {
  const feeProofUrl = await signOptionalObjectUrl(row.feeProofKey, 300);
  return {
    ...row,
    feeProofUrl,
  };
}

export async function listAdminSchemes() {
  const [schemes, awardsSummary] = await Promise.all([
    prisma.scholarshipScheme.findMany({
      include: {
        _count: {
          select: { awards: true },
        },
      },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.studentScholarship.findMany({
      select: {
        schemeId: true,
        applicationStatus: true,
        feePaymentStatus: true,
        cancellationRequested: true,
      },
    }),
  ]);

  const statsMap = new Map();
  for (const row of awardsSummary) {
    if (!statsMap.has(row.schemeId)) {
      statsMap.set(row.schemeId, {
        totalApplicants: 0,
        activeApplicants: 0,
        awardedCount: 0,
        cancellationRequestsCount: 0,
        pendingFeeCount: 0,
      });
    }
    const bucket = statsMap.get(row.schemeId);
    bucket.totalApplicants += 1;
    if (row.applicationStatus !== 'CANCELLED') {
      bucket.activeApplicants += 1;
    }
    if (row.applicationStatus === 'AWARDED') {
      bucket.awardedCount += 1;
    }
    if (row.cancellationRequested) {
      bucket.cancellationRequestsCount += 1;
    }
    if (
      row.feePaymentStatus === 'PENDING_ONLINE' ||
      row.feePaymentStatus === 'PENDING_OFFLINE'
    ) {
      bucket.pendingFeeCount += 1;
    }
  }

  return schemes.map((s) => {
    const stats = statsMap.get(s.id) || {
      totalApplicants: 0,
      activeApplicants: 0,
      awardedCount: 0,
      cancellationRequestsCount: 0,
      pendingFeeCount: 0,
    };
    return {
      ...s,
      applicationFee: roundMoney(s.applicationFee || 0),
      ...stats,
    };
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
      applicationFee: roundMoney(data.applicationFee || 0),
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
      applicationFee: roundMoney(data.applicationFee || 0),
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

export async function listAdminAwards({
  schemeId,
  applicationStatus,
  feePaymentStatus,
  cancellationRequested,
  search,
}) {
  const where = {};
  if (schemeId) where.schemeId = schemeId;
  if (applicationStatus) where.applicationStatus = applicationStatus;
  if (feePaymentStatus) where.feePaymentStatus = feePaymentStatus;
  if (cancellationRequested === 'true') where.cancellationRequested = true;
  if (cancellationRequested === 'false') where.cancellationRequested = false;

  if (search) {
    where.student = {
      OR: [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { rollNumber: { contains: search, mode: 'insensitive' } },
        { studentCode: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  const rows = await prisma.studentScholarship.findMany({
    where,
    include: ADMIN_AWARD_INCLUDE,
    orderBy: [{ cancellationRequested: 'desc' }, { updatedAt: 'desc' }],
  });

  return Promise.all(rows.map(serializeAwardWithProof));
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
        cancellationRequested: false,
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
        feePaymentStatus: 'NOT_REQUIRED',
      },
      include: ADMIN_AWARD_INCLUDE,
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
    const nextDiscountType =
      payload.discountType || existing.discountType || existing.scheme.discountType;
    const nextDiscountValue =
      payload.applicationStatus === 'REJECTED'
        ? 0
        : payload.discountValue !== undefined
          ? roundMoney(payload.discountValue)
          : roundMoney(existing.discountValue);

    if (isAwarded && nextDiscountValue <= 0) {
      throw new AppError(
        'Discount value must be greater than zero when awarding scholarship.',
        400
      );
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
      include: ADMIN_AWARD_INCLUDE,
    });

    const recalculatedFeesCount = await recalculateStudentUnpaidFees(tx, existing.studentId);

    return {
      award: await serializeAwardWithProof(updated),
      recalculatedFeesCount,
    };
  });
}

export async function verifyAdminScholarshipFee(
  awardId,
  _adminId,
  { status, mode, transactionRef }
) {
  const existing = await prisma.studentScholarship.findUnique({
    where: { id: awardId },
    include: { scheme: true },
  });
  if (!existing) {
    throw new AppError('Scholarship application not found.', 404);
  }

  const updated = await prisma.studentScholarship.update({
    where: { id: awardId },
    data: {
      feePaymentStatus: status,
      ...(mode ? { feePaymentMode: mode } : {}),
      ...(transactionRef !== undefined ? { feeTransactionRef: transactionRef } : {}),
    },
    include: ADMIN_AWARD_INCLUDE,
  });

  return serializeAwardWithProof(updated);
}

export async function reviewAdminScholarshipCancellation(
  awardId,
  _adminId,
  { action, remarks }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.studentScholarship.findUnique({
      where: { id: awardId },
      include: { scheme: true },
    });
    if (!existing) {
      throw new AppError('Scholarship application not found.', 404);
    }
    if (!existing.cancellationRequested) {
      throw new AppError('No pending cancellation request found on this application.', 400);
    }

    const updateData =
      action === 'APPROVE'
        ? {
            applicationStatus: 'CANCELLED',
            cancellationRequested: false,
            discountValue: 0,
            remarks:
              remarks ||
              (existing.cancellationReason
                ? `Cancelled by Admin (${existing.cancellationReason})`
                : 'Application cancellation approved by Admin.'),
          }
        : {
            cancellationRequested: false,
            remarks: remarks || existing.remarks || 'Cancellation request declined by Administration.',
          };

    const updated = await tx.studentScholarship.update({
      where: { id: awardId },
      data: updateData,
      include: ADMIN_AWARD_INCLUDE,
    });

    const recalculatedFeesCount = await recalculateStudentUnpaidFees(tx, existing.studentId);

    return {
      award: await serializeAwardWithProof(updated),
      recalculatedFeesCount,
    };
  });
}

// ============================================================================
// STUDENT SCHOLARSHIP PORTAL
// ============================================================================

export async function getStudentScholarshipsOverview(studentId) {
  const [schemes, myScholarshipsRaw, feeSums, paymentConfig] = await Promise.all([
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
    getActivePaymentConfigForStudent(),
  ]);

  const myScholarships = await Promise.all(myScholarshipsRaw.map(serializeAwardWithProof));

  return {
    schemes: schemes.map((s) => ({
      ...s,
      applicationFee: roundMoney(s.applicationFee || 0),
    })),
    myScholarships,
    totalScholarshipSaved: roundMoney(feeSums._sum.scholarshipDiscount || 0),
    paymentConfig,
  };
}

export async function applyStudentScholarship(
  studentId,
  { schemeId, feePaymentMode, feeTransactionRef, confirmed = true, file }
) {
  if (!confirmed) {
    throw new AppError('Please confirm your scholarship application before submitting.', 400);
  }

  const scheme = await prisma.scholarshipScheme.findUnique({ where: { id: schemeId } });
  if (!scheme || !scheme.isActive) {
    throw new AppError('Selected scholarship scheme is not active or does not exist.', 404);
  }

  const existing = await prisma.studentScholarship.findUnique({
    where: {
      studentId_schemeId: { studentId, schemeId },
    },
  });

  if (existing && existing.applicationStatus !== 'CANCELLED') {
    throw new AppError('You have already applied for or received this scholarship.', 409);
  }

  const fee = roundMoney(scheme.applicationFee || 0);
  let resolvedPaymentMode = null;
  let resolvedPaymentStatus = 'NOT_REQUIRED';
  let resolvedRef = null;
  let resolvedProofKey = null;

  if (fee > 0) {
    if (feePaymentMode !== 'ONLINE' && feePaymentMode !== 'OFFLINE') {
      throw new AppError(
        'This scholarship requires an application fee. Please choose Online or Offline payment mode.',
        400
      );
    }
    resolvedPaymentMode = feePaymentMode;

    if (feePaymentMode === 'ONLINE') {
      if (!feeTransactionRef && !file) {
        throw new AppError(
          'Please enter a transaction reference or attach payment proof for online fee payment.',
          400
        );
      }
      resolvedPaymentStatus = 'PENDING_ONLINE';
      resolvedRef = feeTransactionRef || null;
    } else {
      resolvedPaymentStatus = 'PENDING_OFFLINE';
      resolvedRef = feeTransactionRef || null;
    }

    if (file && Buffer.isBuffer(file.buffer)) {
      const ext = PROOF_MIME_TO_EXT[file.mimetype];
      if (!ext) {
        throw new AppError(
          'Unsupported proof file format. Allowed: PNG, JPEG, WEBP, PDF.',
          400
        );
      }
      resolvedProofKey = `scholarship-proofs/${studentId}/${crypto.randomUUID()}.${ext}`;
      await uploadBuffer({
        buffer: file.buffer,
        key: resolvedProofKey,
        contentType: file.mimetype,
        metadata: {
          studentId,
          schemeId,
        },
      });
    }
  }

  if (existing?.feeProofKey && resolvedProofKey && existing.feeProofKey !== resolvedProofKey) {
    try {
      await deleteObject(existing.feeProofKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old Scholarship Proof]', err.message);
    }
  }

  const saved = existing
    ? await prisma.studentScholarship.update({
        where: { id: existing.id },
        data: {
          applicationStatus: 'APPLIED',
          testScore: null,
          maxScore: null,
          discountType: scheme.discountType,
          discountValue: 0,
          remarks: null,
          awardedByAdminId: null,
          awardedAt: null,
          feePaymentMode: resolvedPaymentMode,
          feePaymentStatus: resolvedPaymentStatus,
          feeTransactionRef: resolvedRef,
          feeProofKey: resolvedProofKey,
          cancellationRequested: false,
          cancellationReason: null,
          cancellationRequestedAt: null,
        },
        include: { scheme: true },
      })
    : await prisma.studentScholarship.create({
        data: {
          studentId,
          schemeId,
          applicationStatus: 'APPLIED',
          discountType: scheme.discountType,
          discountValue: 0,
          feePaymentMode: resolvedPaymentMode,
          feePaymentStatus: resolvedPaymentStatus,
          feeTransactionRef: resolvedRef,
          feeProofKey: resolvedProofKey,
        },
        include: { scheme: true },
      });

  return serializeAwardWithProof(saved);
}

export async function requestStudentScholarshipCancellation(studentId, applicationId, { reason }) {
  const existing = await prisma.studentScholarship.findUnique({
    where: { id: applicationId },
    include: { scheme: true },
  });

  if (!existing) {
    throw new AppError('Scholarship application not found.', 404);
  }

  if (existing.studentId !== studentId) {
    throw new AppError('Access denied. This scholarship application belongs to another student.', 403);
  }

  if (existing.applicationStatus !== 'APPLIED') {
    throw new AppError(
      'Cancellation requests can only be submitted while your application is in APPLIED state.',
      400
    );
  }

  if (existing.cancellationRequested) {
    throw new AppError('A cancellation request is already pending for this application.', 409);
  }

  const updated = await prisma.studentScholarship.update({
    where: { id: applicationId },
    data: {
      cancellationRequested: true,
      cancellationReason: reason,
      cancellationRequestedAt: new Date(),
    },
    include: { scheme: true },
  });

  return serializeAwardWithProof(updated);
}
