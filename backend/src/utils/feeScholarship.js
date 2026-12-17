import { roundMoney } from './date.js';

function formatAwardLabel(award) {
  const title = award?.scheme?.title || 'Scholarship';
  const val = Number(award?.discountValue || 0);
  if (award?.discountType === 'PERCENTAGE') {
    return `${title} (${val}%)`;
  }
  return `${title} (INR ${val})`;
}

/**
 * Computes net payable FeeRecord fields by applying all AWARDED scholarships
 * matching the fee category (or ALL categories).
 */
export async function applyActiveScholarshipsToFee(
  prismaTx,
  studentId,
  { feeCategory = 'TUITION', originalAmount }
) {
  const gross = Math.max(0, roundMoney(originalAmount));

  const awardedScholarships = await prismaTx.studentScholarship.findMany({
    where: {
      studentId,
      applicationStatus: 'AWARDED',
      discountValue: { gt: 0 },
      scheme: { isActive: true },
    },
    include: {
      scheme: {
        select: {
          title: true,
          applicableFeeCategory: true,
          isActive: true,
        },
      },
    },
    orderBy: { awardedAt: 'asc' },
  });

  const applicable = awardedScholarships.filter((award) => {
    const scope = String(award.scheme?.applicableFeeCategory || 'ALL').toUpperCase();
    return scope === 'ALL' || scope === String(feeCategory || 'TUITION').toUpperCase();
  });

  let rawDiscount = 0;
  const labels = [];

  for (const award of applicable) {
    const val = Number(award.discountValue || 0);
    if (val <= 0) continue;

    if (String(award.discountType).toUpperCase() === 'PERCENTAGE') {
      rawDiscount += roundMoney((gross * val) / 100);
    } else {
      rawDiscount += roundMoney(val);
    }
    labels.push(formatAwardLabel(award));
  }

  const scholarshipDiscount = Math.min(gross, roundMoney(rawDiscount));
  const totalAmount = Math.max(0, roundMoney(gross - scholarshipDiscount));

  return {
    originalAmount: gross,
    scholarshipDiscount,
    scholarshipLabel: scholarshipDiscount > 0 ? labels.join(', ') : null,
    totalAmount,
  };
}

/**
 * Recalculates scholarship deductions across all non-PAID fee records for a student.
 */
export async function recalculateStudentUnpaidFees(prismaTx, studentId) {
  const rows = await prismaTx.feeRecord.findMany({
    where: {
      studentId,
      status: { not: 'PAID' },
    },
  });

  let updatedCount = 0;

  for (const row of rows) {
    const gross = roundMoney(row.originalAmount ?? row.totalAmount);
    const paid = roundMoney(row.paidAmount);

    const calc = await applyActiveScholarshipsToFee(prismaTx, studentId, {
      feeCategory: row.feeCategory || 'TUITION',
      originalAmount: gross,
    });

    // Never shrink net totalAmount below already approved paidAmount.
    const nextTotalAmount = Math.max(paid, calc.totalAmount);
    const effectiveDiscount = roundMoney(gross - nextTotalAmount);

    let nextStatus = row.status;
    if (paid >= nextTotalAmount) {
      nextStatus = 'PAID';
    } else if (row.status === 'UNDER_REVIEW') {
      nextStatus = 'UNDER_REVIEW';
    } else if (paid > 0) {
      nextStatus = 'PARTIAL';
    } else {
      nextStatus = 'PENDING';
    }

    await prismaTx.feeRecord.update({
      where: { id: row.id },
      data: {
        originalAmount: calc.originalAmount,
        scholarshipDiscount: Math.max(0, effectiveDiscount),
        scholarshipLabel: effectiveDiscount > 0 ? calc.scholarshipLabel : null,
        totalAmount: nextTotalAmount,
        status: nextStatus,
      },
    });
    updatedCount += 1;
  }

  return updatedCount;
}
