import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import {
  deleteObject,
  getSignedDownloadUrl,
  uploadBuffer,
} from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { roundMoney, toUtcDateOnly } from '../../utils/date.js';
import { applyActiveScholarshipsToFee } from '../../utils/feeScholarship.js';

const QR_MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export async function signOptionalObjectUrl(key, expiresInSeconds = 300) {
  if (!key) return null;
  try {
    return await getSignedDownloadUrl({ key, expiresInSeconds });
  } catch (err) {
    console.warn('[Storage Warning - Pre-signed URL]', err.message);
    return null;
  }
}

export function serializeFeeRecord(record) {
  if (!record) return null;
  const totalAmount = roundMoney(record.totalAmount);
  const originalAmount = roundMoney(record.originalAmount ?? totalAmount);
  const scholarshipDiscount = roundMoney(record.scholarshipDiscount || 0);
  const paidAmount = roundMoney(record.paidAmount);
  return {
    ...record,
    feeCategory: record.feeCategory || 'TUITION',
    originalAmount,
    scholarshipDiscount,
    scholarshipLabel: record.scholarshipLabel || null,
    totalAmount,
    paidAmount,
    pendingAmount: Math.max(0, roundMoney(totalAmount - paidAmount)),
  };
}

export function serializeFeePayment(payment, proofImageUrl = null) {
  if (!payment) return null;
  return {
    ...payment,
    amount: roundMoney(payment.amount),
    proofImageUrl,
  };
}

async function formatPaymentConfig(config) {
  if (!config) return null;
  const qrImageUrl = await signOptionalObjectUrl(config.qrImageKey, 300);
  return {
    ...config,
    qrImageUrl,
  };
}

export async function getPaymentConfigAdmin() {
  const config = await prisma.paymentConfig.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  return formatPaymentConfig(config);
}

export async function getActivePaymentConfigForStudent() {
  const config = await prisma.paymentConfig.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  });
  return formatPaymentConfig(config);
}

export async function upsertPaymentConfig(data) {
  const existing = await prisma.paymentConfig.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  const saved = existing
    ? await prisma.paymentConfig.update({
        where: { id: existing.id },
        data,
      })
    : await prisma.paymentConfig.create({
        data,
      });

  return formatPaymentConfig(saved);
}

export async function uploadPaymentQrImage(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError('QR code image file is required.', 400);
  }

  const ext = QR_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported QR format. Allowed: PNG, JPEG, WEBP.', 400);
  }

  const existing = await prisma.paymentConfig.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (!existing) {
    throw new AppError(
      'Please save Payment Gateway details first before uploading a QR code image.',
      400
    );
  }

  const newKey = `payment-qr/${crypto.randomUUID()}.${ext}`;
  const oldKey = existing.qrImageKey;

  await uploadBuffer({
    buffer: file.buffer,
    key: newKey,
    contentType: file.mimetype,
    metadata: { module: 'payment-config' },
  });

  const updated = await prisma.paymentConfig.update({
    where: { id: existing.id },
    data: { qrImageKey: newKey },
  });

  if (oldKey && oldKey !== newKey) {
    try {
      await deleteObject(oldKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old QR]', err.message);
    }
  }

  return formatPaymentConfig(updated);
}

// ============================================================================
// ADMIN FEE RECORDS & PAYMENT VERIFICATION
// ============================================================================

export async function listAdminFeeRecords({
  studentId,
  className,
  section,
  academicYear,
  feeCategory,
  status,
}) {
  const where = {};
  if (studentId) where.studentId = studentId;
  if (academicYear) where.academicYear = academicYear;
  if (feeCategory) where.feeCategory = feeCategory;
  if (status) where.status = status;

  const studentWhere = {};
  if (className) studentWhere.className = className;
  if (section) studentWhere.section = section;
  if (Object.keys(studentWhere).length > 0) {
    where.student = studentWhere;
  }

  const records = await prisma.feeRecord.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          rollNumber: true,
          studentCode: true,
          firstName: true,
          lastName: true,
          className: true,
          section: true,
        },
      },
    },
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
  });

  return records.map(serializeFeeRecord);
}

export async function createFeeRecords({
  studentId,
  className,
  section,
  feeTitle,
  feeCategory = 'TUITION',
  academicYear,
  dueDate,
  totalAmount,
}) {
  const dueOnly = toUtcDateOnly(dueDate);
  if (!dueOnly) {
    throw new AppError('Invalid due date.', 400);
  }

  if (studentId) {
    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) {
      throw new AppError('Selected student not found.', 404);
    }

    const record = await prisma.$transaction(async (tx) => {
      const calc = await applyActiveScholarshipsToFee(tx, studentId, {
        feeCategory,
        originalAmount: totalAmount,
      });

      return tx.feeRecord.create({
        data: {
          studentId,
          feeTitle,
          feeCategory,
          academicYear,
          dueDate: dueOnly,
          originalAmount: calc.originalAmount,
          scholarshipDiscount: calc.scholarshipDiscount,
          scholarshipLabel: calc.scholarshipLabel,
          totalAmount: calc.totalAmount,
          paidAmount: 0,
          status: calc.totalAmount <= 0 ? 'PAID' : 'PENDING',
        },
        include: {
          student: {
            select: {
              id: true,
              rollNumber: true,
              firstName: true,
              lastName: true,
              className: true,
              section: true,
            },
          },
        },
      });
    });

    return {
      createdCount: 1,
      records: [serializeFeeRecord(record)],
    };
  }

  const targetStudents = await prisma.student.findMany({
    where: {
      isActive: true,
      className,
      ...(section ? { section } : {}),
    },
    select: { id: true },
  });

  if (targetStudents.length === 0) {
    throw new AppError(
      'No active students found matching the specified class/section.',
      404
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const rows = [];
    for (const stu of targetStudents) {
      // eslint-disable-next-line no-await-in-loop
      const calc = await applyActiveScholarshipsToFee(tx, stu.id, {
        feeCategory,
        originalAmount: totalAmount,
      });

      // eslint-disable-next-line no-await-in-loop
      const row = await tx.feeRecord.create({
        data: {
          studentId: stu.id,
          feeTitle,
          feeCategory,
          academicYear,
          dueDate: dueOnly,
          originalAmount: calc.originalAmount,
          scholarshipDiscount: calc.scholarshipDiscount,
          scholarshipLabel: calc.scholarshipLabel,
          totalAmount: calc.totalAmount,
          paidAmount: 0,
          status: calc.totalAmount <= 0 ? 'PAID' : 'PENDING',
        },
      });
      rows.push(row);
    }
    return rows;
  });

  return {
    createdCount: created.length,
    records: created.map(serializeFeeRecord),
  };
}

export async function updateFeeRecord(
  id,
  { feeTitle, feeCategory, academicYear, dueDate, totalAmount }
) {
  const existing = await prisma.feeRecord.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Fee record not found.', 404);
  }

  const dueOnly = toUtcDateOnly(dueDate);
  if (!dueOnly) throw new AppError('Invalid due date.', 400);

  const nextCategory = feeCategory || existing.feeCategory || 'TUITION';

  const updated = await prisma.$transaction(async (tx) => {
    const paid = roundMoney(existing.paidAmount);
    const calc = await applyActiveScholarshipsToFee(tx, existing.studentId, {
      feeCategory: nextCategory,
      originalAmount: totalAmount,
    });

    if (calc.totalAmount < paid) {
      throw new AppError(
        `Net payable amount (${calc.totalAmount}) cannot be less than already paid amount (${paid}).`,
        400
      );
    }

    const nextStatus =
      existing.status === 'UNDER_REVIEW'
        ? 'UNDER_REVIEW'
        : paid >= calc.totalAmount
          ? 'PAID'
          : paid > 0
            ? 'PARTIAL'
            : 'PENDING';

    return tx.feeRecord.update({
      where: { id },
      data: {
        feeTitle,
        feeCategory: nextCategory,
        academicYear,
        dueDate: dueOnly,
        originalAmount: calc.originalAmount,
        scholarshipDiscount: calc.scholarshipDiscount,
        scholarshipLabel: calc.scholarshipLabel,
        totalAmount: calc.totalAmount,
        status: nextStatus,
      },
    });
  });

  return serializeFeeRecord(updated);
}

export async function deleteFeeRecord(id) {
  const existing = await prisma.feeRecord.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Fee record not found.', 404);
  }

  if (Number(existing.paidAmount) > 0) {
    throw new AppError(
      'Cannot delete a fee record that already has paid amounts.',
      400
    );
  }

  await prisma.feeRecord.delete({ where: { id } });
  return { id };
}

export async function listAdminFeePayments({ status, studentId }) {
  const where = {};
  if (status) where.status = status;
  if (studentId) where.studentId = studentId;

  const payments = await prisma.feePayment.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          rollNumber: true,
          studentCode: true,
          firstName: true,
          lastName: true,
          className: true,
          section: true,
        },
      },
      feeRecord: {
        select: {
          id: true,
          feeTitle: true,
          feeCategory: true,
          academicYear: true,
          originalAmount: true,
          scholarshipDiscount: true,
          scholarshipLabel: true,
          totalAmount: true,
          paidAmount: true,
          status: true,
        },
      },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });

  return Promise.all(
    payments.map(async (p) => {
      const proofImageUrl = await signOptionalObjectUrl(p.proofImageKey, 300);
      return serializeFeePayment(
        {
          ...p,
          feeRecord: p.feeRecord ? serializeFeeRecord(p.feeRecord) : null,
        },
        proofImageUrl
      );
    })
  );
}

export async function verifyAdminFeePayment(paymentId, adminId, { status }) {
  const payment = await prisma.feePayment.findUnique({
    where: { id: paymentId },
    include: { feeRecord: true },
  });

  if (!payment) {
    throw new AppError('Fee payment not found.', 404);
  }

  if (payment.status !== 'PENDING') {
    throw new AppError('This payment has already been verified.', 400);
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.feePayment.update({
      where: { id: paymentId },
      data: {
        status,
        verifiedByAdminId: adminId,
      },
    });

    const feeRecord = await tx.feeRecord.findUnique({
      where: { id: payment.feeRecordId },
    });

    const currentPaid = roundMoney(feeRecord.paidAmount);
    const totalAmount = roundMoney(feeRecord.totalAmount);

    let updatedFeeRecord;
    if (status === 'APPROVED') {
      const nextPaid = roundMoney(currentPaid + Number(payment.amount));
      const nextStatus =
        nextPaid >= totalAmount ? 'PAID' : nextPaid > 0 ? 'PARTIAL' : 'PENDING';

      updatedFeeRecord = await tx.feeRecord.update({
        where: { id: feeRecord.id },
        data: {
          paidAmount: nextPaid,
          status: nextStatus,
        },
      });
    } else {
      const remainingPending = await tx.feePayment.count({
        where: {
          feeRecordId: feeRecord.id,
          status: 'PENDING',
          id: { not: payment.id },
        },
      });

      if (remainingPending === 0) {
        const restoredStatus =
          currentPaid >= totalAmount
            ? 'PAID'
            : currentPaid > 0
              ? 'PARTIAL'
              : 'PENDING';

        updatedFeeRecord = await tx.feeRecord.update({
          where: { id: feeRecord.id },
          data: { status: restoredStatus },
        });
      } else {
        updatedFeeRecord = feeRecord;
      }
    }

    return {
      payment: serializeFeePayment(updatedPayment),
      feeRecord: serializeFeeRecord(updatedFeeRecord),
    };
  });

  return result;
}

export async function recordOfflineFeePayment(
  feeRecordId,
  adminId,
  { amount, paymentMethod, transactionRef, paidAt, remarks }
) {
  return prisma.$transaction(async (tx) => {
    const feeRecord = await tx.feeRecord.findUnique({
      where: { id: feeRecordId },
    });
    if (!feeRecord) {
      throw new AppError('Fee record not found.', 404);
    }
    if (feeRecord.status === 'PAID') {
      throw new AppError('This fee record is already fully paid.', 400);
    }

    const totalAmount = roundMoney(feeRecord.totalAmount);
    const currentPaid = roundMoney(feeRecord.paidAmount);
    const remainingDue = roundMoney(totalAmount - currentPaid);
    const requestedAmount = roundMoney(amount);

    if (requestedAmount <= 0 || requestedAmount > remainingDue) {
      throw new AppError(
        `Offline payment amount must be between 0.01 and remaining due (${remainingDue}).`,
        400
      );
    }

    const yearToken = new Date().getUTCFullYear();
    const randomToken = crypto.randomBytes(3).toString('hex').toUpperCase();
    const receiptNumber = `RCPT-OFF-${yearToken}-${randomToken}`;

    const refParts = [transactionRef, remarks ? `Note: ${remarks}` : null].filter(Boolean);
    const resolvedRef = refParts.length > 0 ? refParts.join(' • ') : null;

    const payment = await tx.feePayment.create({
      data: {
        feeRecordId: feeRecord.id,
        studentId: feeRecord.studentId,
        amount: requestedAmount,
        paymentMethod,
        transactionRef: resolvedRef,
        receiptNumber,
        proofImageKey: null,
        status: 'APPROVED',
        paidAt: paidAt || new Date(),
        verifiedByAdminId: adminId,
      },
    });

    const nextPaid = roundMoney(currentPaid + requestedAmount);
    const nextStatus =
      nextPaid >= totalAmount ? 'PAID' : nextPaid > 0 ? 'PARTIAL' : 'PENDING';

    const updatedFeeRecord = await tx.feeRecord.update({
      where: { id: feeRecord.id },
      data: {
        paidAmount: nextPaid,
        status: nextStatus,
      },
    });

    return {
      payment: serializeFeePayment(payment),
      feeRecord: serializeFeeRecord(updatedFeeRecord),
    };
  });
}
