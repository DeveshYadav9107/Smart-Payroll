import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { getTodayUtcDate, roundMoney } from '../../utils/date.js';
import { applyActiveScholarshipsToFee } from '../../utils/feeScholarship.js';
import { serializeFeeRecord } from '../payments/payment.service.js';

function addDaysUtc(baseDate, days) {
  const next = new Date(baseDate.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export async function listAdminRoutes() {
  const [routes, activeCounts] = await Promise.all([
    prisma.transportRoute.findMany({
      include: {
        stops: {
          orderBy: [{ sequenceOrder: 'asc' }, { stopName: 'asc' }],
        },
      },
      orderBy: [{ routeCode: 'asc' }],
    }),
    prisma.studentTransport.groupBy({
      by: ['routeId'],
      where: { status: 'ACTIVE' },
      _count: { _all: true },
    }),
  ]);

  const countMap = new Map(activeCounts.map((c) => [c.routeId, c._count._all]));

  return routes.map((r) => ({
    ...r,
    activeStudentsCount: countMap.get(r.id) || 0,
  }));
}

export async function createAdminRoute(data) {
  return prisma.transportRoute.create({
    data: {
      ...data,
      routeCode: data.routeCode.toUpperCase(),
    },
    include: { stops: true },
  });
}

export async function updateAdminRoute(id, data) {
  const existing = await prisma.transportRoute.findUnique({ where: { id } });
  if (!existing) throw new AppError('Transport route not found.', 404);

  return prisma.transportRoute.update({
    where: { id },
    data: {
      ...data,
      routeCode: data.routeCode.toUpperCase(),
    },
    include: {
      stops: {
        orderBy: [{ sequenceOrder: 'asc' }, { stopName: 'asc' }],
      },
    },
  });
}

export async function deleteAdminRoute(id) {
  const existing = await prisma.transportRoute.findUnique({ where: { id } });
  if (!existing) throw new AppError('Transport route not found.', 404);

  const allocCount = await prisma.studentTransport.count({
    where: { routeId: id, status: 'ACTIVE' },
  });
  if (allocCount > 0) {
    throw new AppError(
      'Cannot delete route while active students are opted in. Reassign or deactivate the route instead.',
      409
    );
  }

  await prisma.studentTransport.deleteMany({ where: { routeId: id } });
  await prisma.transportRoute.delete({ where: { id } });
  return { id };
}

export async function createAdminStop(routeId, data) {
  const route = await prisma.transportRoute.findUnique({ where: { id: routeId } });
  if (!route) throw new AppError('Transport route not found.', 404);

  return prisma.transportStop.create({
    data: {
      routeId,
      ...data,
      monthlyFee: roundMoney(data.monthlyFee),
    },
  });
}

export async function updateAdminStop(stopId, data) {
  const existing = await prisma.transportStop.findUnique({ where: { id: stopId } });
  if (!existing) throw new AppError('Transport stop not found.', 404);

  return prisma.transportStop.update({
    where: { id: stopId },
    data: {
      ...data,
      monthlyFee: roundMoney(data.monthlyFee),
    },
  });
}

export async function deleteAdminStop(stopId) {
  const existing = await prisma.transportStop.findUnique({ where: { id: stopId } });
  if (!existing) throw new AppError('Transport stop not found.', 404);

  const activeAlloc = await prisma.studentTransport.count({
    where: { stopId, status: 'ACTIVE' },
  });
  if (activeAlloc > 0) {
    throw new AppError(
      'Cannot delete stop while active students are assigned to it.',
      409
    );
  }

  await prisma.studentTransport.deleteMany({ where: { stopId } });
  await prisma.transportStop.delete({ where: { id: stopId } });
  return { id: stopId };
}

export async function listAdminAllocations({ routeId, status, search }) {
  const where = {};
  if (routeId) where.routeId = routeId;
  if (status) where.status = status;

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

  return prisma.studentTransport.findMany({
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
          phone: true,
        },
      },
      route: {
        select: {
          id: true,
          routeCode: true,
          routeName: true,
          campusName: true,
          vehicleNumber: true,
          driverName: true,
          driverPhone: true,
        },
      },
      stop: {
        select: {
          id: true,
          stopName: true,
          pickupTime: true,
          dropTime: true,
          monthlyFee: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });
}

// ============================================================================
// STUDENT SELF-SERVICE TRANSPORT
// ============================================================================

export async function getStudentTransportOverview(studentId) {
  const [routes, allocation] = await Promise.all([
    prisma.transportRoute.findMany({
      where: { isActive: true },
      include: {
        stops: {
          where: { isActive: true },
          orderBy: [{ sequenceOrder: 'asc' }, { stopName: 'asc' }],
        },
      },
      orderBy: [{ routeCode: 'asc' }],
    }),
    prisma.studentTransport.findUnique({
      where: { studentId },
      include: {
        route: true,
        stop: true,
      },
    }),
  ]);

  let linkedFeeRecord = null;
  if (allocation?.feeRecordId) {
    const feeRow = await prisma.feeRecord.findUnique({
      where: { id: allocation.feeRecordId },
    });
    if (feeRow) {
      linkedFeeRecord = serializeFeeRecord(feeRow);
    }
  }

  return {
    routes,
    allocation: allocation ? { ...allocation, feeRecord: linkedFeeRecord } : null,
  };
}

export async function optInStudentTransport(studentId, { routeId, stopId, billingCycle }) {
  return prisma.$transaction(async (tx) => {
    const student = await tx.student.findUnique({
      where: { id: studentId },
      select: { id: true, academicYear: true, isActive: true },
    });
    if (!student || !student.isActive) {
      throw new AppError('Active student account not found.', 404);
    }

    const [route, stop] = await Promise.all([
      tx.transportRoute.findUnique({ where: { id: routeId } }),
      tx.transportStop.findUnique({ where: { id: stopId } }),
    ]);

    if (!route || !route.isActive) {
      throw new AppError('Selected transport route is not available.', 404);
    }
    if (!stop || !stop.isActive || stop.routeId !== route.id) {
      throw new AppError('Selected pickup/drop stop is invalid for this route.', 400);
    }

    const multiplier = billingCycle === 'QUARTERLY' ? 3 : 1;
    const optedFeeAmount = roundMoney(Number(stop.monthlyFee || 0) * multiplier);
    const feeTitle = `Transport Fee — ${route.routeCode}: ${stop.stopName} (${billingCycle})`;
    const dueDate = addDaysUtc(getTodayUtcDate(), 15);

    const feeCalc = await applyActiveScholarshipsToFee(tx, studentId, {
      feeCategory: 'TRANSPORT',
      originalAmount: optedFeeAmount,
    });

    const existingAlloc = await tx.studentTransport.findUnique({
      where: { studentId },
    });

    let linkedFee = null;
    if (existingAlloc?.feeRecordId) {
      const existingFee = await tx.feeRecord.findUnique({
        where: { id: existingAlloc.feeRecordId },
      });

      if (existingFee && Number(existingFee.paidAmount) === 0) {
        const pendingPayments = await tx.feePayment.count({
          where: { feeRecordId: existingFee.id, status: 'PENDING' },
        });
        if (pendingPayments === 0) {
          linkedFee = await tx.feeRecord.update({
            where: { id: existingFee.id },
            data: {
              feeTitle,
              feeCategory: 'TRANSPORT',
              academicYear: student.academicYear,
              dueDate,
              originalAmount: feeCalc.originalAmount,
              scholarshipDiscount: feeCalc.scholarshipDiscount,
              scholarshipLabel: feeCalc.scholarshipLabel,
              totalAmount: feeCalc.totalAmount,
              status: feeCalc.totalAmount <= 0 ? 'PAID' : 'PENDING',
            },
          });
        }
      }
    }

    if (!linkedFee) {
      linkedFee = await tx.feeRecord.create({
        data: {
          studentId,
          feeTitle,
          feeCategory: 'TRANSPORT',
          academicYear: student.academicYear,
          dueDate,
          originalAmount: feeCalc.originalAmount,
          scholarshipDiscount: feeCalc.scholarshipDiscount,
          scholarshipLabel: feeCalc.scholarshipLabel,
          totalAmount: feeCalc.totalAmount,
          paidAmount: 0,
          status: feeCalc.totalAmount <= 0 ? 'PAID' : 'PENDING',
        },
      });
    }

    const allocation = await tx.studentTransport.upsert({
      where: { studentId },
      update: {
        routeId: route.id,
        stopId: stop.id,
        billingCycle,
        optedFeeAmount,
        status: 'ACTIVE',
        optedAt: new Date(),
        feeRecordId: linkedFee.id,
      },
      create: {
        studentId,
        routeId: route.id,
        stopId: stop.id,
        billingCycle,
        optedFeeAmount,
        status: 'ACTIVE',
        optedAt: new Date(),
        feeRecordId: linkedFee.id,
      },
      include: {
        route: true,
        stop: true,
      },
    });

    return {
      allocation,
      feeRecord: serializeFeeRecord(linkedFee),
    };
  });
}

export async function optOutStudentTransport(studentId) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.studentTransport.findUnique({
      where: { studentId },
    });

    if (!existing || existing.status === 'OPTED_OUT') {
      throw new AppError('No active transport subscription found.', 400);
    }

    let nextFeeRecordId = existing.feeRecordId;
    let feeActionMessage = 'Transport facility opted out.';

    if (existing.feeRecordId) {
      const fee = await tx.feeRecord.findUnique({
        where: { id: existing.feeRecordId },
      });

      if (fee) {
        const pendingPayments = await tx.feePayment.count({
          where: { feeRecordId: fee.id, status: 'PENDING' },
        });
        if (Number(fee.paidAmount) === 0 && pendingPayments === 0) {
          await tx.feeRecord.delete({ where: { id: fee.id } });
          nextFeeRecordId = null;
          feeActionMessage = 'Transport facility opted out and the unpaid transport fee record was removed.';
        } else {
          feeActionMessage =
            'Transport opted out. Existing paid or under-review fee records were preserved in billing history.';
        }
      }
    }

    const updated = await tx.studentTransport.update({
      where: { studentId },
      data: {
        status: 'OPTED_OUT',
        feeRecordId: nextFeeRecordId,
      },
      include: {
        route: true,
        stop: true,
      },
    });

    return {
      allocation: updated,
      message: feeActionMessage,
    };
  });
}
