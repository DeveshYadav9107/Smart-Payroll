import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { roundMoney } from '../../utils/date.js';
import { buildFeeStatementPdfBuffer } from '../../utils/pdfStatement.js';
import { getSchoolProfile } from '../admin/school.service.js';

const STUDENT_BRIEF_SELECT = {
  id: true,
  studentCode: true,
  rollNumber: true,
  firstName: true,
  lastName: true,
  className: true,
  section: true,
  academicYear: true,
  guardianName: true,
};

function summarizeFeeRecords(records) {
  let totalFees = 0;
  let totalScholarship = 0;
  let netPayable = 0;
  let totalPaid = 0;

  for (const r of records) {
    const net = roundMoney(r.totalAmount || 0);
    const orig = roundMoney(r.originalAmount ?? net);
    const disc = roundMoney(r.scholarshipDiscount || 0);
    const paid = roundMoney(r.paidAmount || 0);

    totalFees += orig;
    totalScholarship += disc;
    netPayable += net;
    totalPaid += paid;
  }

  return {
    totalFees: roundMoney(totalFees),
    totalScholarship: roundMoney(totalScholarship),
    netPayable: roundMoney(netPayable),
    totalPaid: roundMoney(totalPaid),
    balanceDue: Math.max(0, roundMoney(netPayable - totalPaid)),
  };
}

export async function listAdminFeeStatements({ studentId, academicYear, search }) {
  const where = {};
  if (studentId) where.studentId = studentId;
  if (academicYear) where.academicYear = { contains: academicYear, mode: 'insensitive' };
  if (search) {
    where.OR = [
      { statementNumber: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { student: { firstName: { contains: search, mode: 'insensitive' } } },
      { student: { lastName: { contains: search, mode: 'insensitive' } } },
      { student: { rollNumber: { contains: search, mode: 'insensitive' } } },
      { student: { studentCode: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return prisma.feeStatement.findMany({
    where,
    include: {
      student: { select: STUDENT_BRIEF_SELECT },
    },
    orderBy: [{ issuedAt: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function generateFeeStatementAdmin(
  adminId,
  { studentId, academicYear, title, remarks }
) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: STUDENT_BRIEF_SELECT,
  });
  if (!student) {
    throw new AppError('Student not found.', 404);
  }

  const feeRecords = await prisma.feeRecord.findMany({
    where: {
      studentId,
      academicYear: { equals: academicYear, mode: 'insensitive' },
    },
  });

  const totals = summarizeFeeRecords(feeRecords);
  const yearToken = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const statementNumber = `STMT-${yearToken}-${suffix}`;

  return prisma.feeStatement.create({
    data: {
      statementNumber,
      studentId,
      academicYear,
      title: title || `Official Fee Statement (${academicYear})`,
      ...totals,
      remarks: remarks || null,
      issuedByAdminId: adminId,
      issuedAt: new Date(),
    },
    include: {
      student: { select: STUDENT_BRIEF_SELECT },
    },
  });
}

export async function deleteFeeStatementAdmin(id) {
  const existing = await prisma.feeStatement.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Fee statement not found.', 404);
  }
  await prisma.feeStatement.delete({ where: { id } });
  return { id };
}

async function generateStatementPdfPayload({ statement, student, academicYearFilter }) {
  const whereRecords = {
    studentId: student.id,
    ...(academicYearFilter
      ? { academicYear: { equals: academicYearFilter, mode: 'insensitive' } }
      : {}),
  };

  const [school, feeRecords] = await Promise.all([
    getSchoolProfile(),
    prisma.feeRecord.findMany({
      where: whereRecords,
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const recordIds = feeRecords.map((r) => r.id);
  const payments =
    recordIds.length > 0
      ? await prisma.feePayment.findMany({
          where: {
            studentId: student.id,
            feeRecordId: { in: recordIds },
            status: 'APPROVED',
          },
          orderBy: [{ paidAt: 'desc' }],
        })
      : [];

  const buffer = await buildFeeStatementPdfBuffer({
    school,
    student,
    statement,
    feeRecords,
    payments,
  });

  const safeRoll = String(student.rollNumber || student.studentCode || 'Student').replace(
    /[^a-zA-Z0-9_-]/g,
    '_'
  );
  const safeStmt = String(statement.statementNumber || 'LIVE').replace(/[^a-zA-Z0-9_-]/g, '_');

  return {
    filename: `RMS_Fee_Statement_${safeRoll}_${safeStmt}.pdf`,
    buffer,
  };
}

export async function buildFeeStatementPdfAdmin(statementId) {
  const statement = await prisma.feeStatement.findUnique({
    where: { id: statementId },
    include: { student: { select: STUDENT_BRIEF_SELECT } },
  });
  if (!statement) {
    throw new AppError('Fee statement not found.', 404);
  }

  return generateStatementPdfPayload({
    statement,
    student: statement.student,
    academicYearFilter: statement.academicYear,
  });
}

export async function listStudentFeeStatements(studentId) {
  const [student, statements, allRecords] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: STUDENT_BRIEF_SELECT,
    }),
    prisma.feeStatement.findMany({
      where: { studentId },
      orderBy: [{ issuedAt: 'desc' }, { createdAt: 'desc' }],
    }),
    prisma.feeRecord.findMany({
      where: { studentId },
      orderBy: [{ dueDate: 'asc' }],
    }),
  ]);

  if (!student) {
    throw new AppError('Student profile not found.', 404);
  }

  const liveTotals = summarizeFeeRecords(allRecords);

  return {
    statements,
    liveSummary: {
      academicYear: student.academicYear,
      recordsCount: allRecords.length,
      ...liveTotals,
    },
  };
}

export async function buildStudentFeeStatementPdf(studentId, statementId) {
  if (statementId === 'live') {
    const [student, allRecords] = await Promise.all([
      prisma.student.findUnique({
        where: { id: studentId },
        select: STUDENT_BRIEF_SELECT,
      }),
      prisma.feeRecord.findMany({
        where: { studentId },
        orderBy: [{ dueDate: 'asc' }],
      }),
    ]);

    if (!student) {
      throw new AppError('Student profile not found.', 404);
    }

    const liveTotals = summarizeFeeRecords(allRecords);
    const liveStatement = {
      statementNumber: `LIVE-${new Date().getUTCFullYear()}`,
      academicYear: student.academicYear,
      title: 'Consolidated Student Fee Statement (Live)',
      issuedAt: new Date(),
      remarks: 'Generated directly from current student fee ledger.',
      ...liveTotals,
    };

    return generateStatementPdfPayload({
      statement: liveStatement,
      student,
      academicYearFilter: null,
    });
  }

  const statement = await prisma.feeStatement.findUnique({
    where: { id: statementId },
    include: { student: { select: STUDENT_BRIEF_SELECT } },
  });

  if (!statement) {
    throw new AppError('Fee statement not found.', 404);
  }

  if (statement.studentId !== studentId) {
    throw new AppError('Access denied. This fee statement belongs to another student.', 403);
  }

  return generateStatementPdfPayload({
    statement,
    student: statement.student,
    academicYearFilter: statement.academicYear,
  });
}
