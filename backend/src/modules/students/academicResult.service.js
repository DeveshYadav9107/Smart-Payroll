import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { roundMoney } from '../../utils/date.js';
import { computeExamGrade } from './adminStudent.service.js';

export async function listAcademicResultsAdmin({ studentId, academicYear }) {
  const where = {};
  if (studentId) where.studentId = studentId;
  if (academicYear) where.academicYear = { contains: academicYear, mode: 'insensitive' };

  return prisma.studentAcademicResult.findMany({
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
        },
      },
    },
    orderBy: [{ academicYear: 'asc' }, { className: 'asc' }],
  });
}

export async function createAcademicResultAdmin(payload) {
  const student = await prisma.student.findUnique({
    where: { id: payload.studentId },
    select: { id: true },
  });
  if (!student) {
    throw new AppError('Student not found.', 404);
  }

  const existing = await prisma.studentAcademicResult.findFirst({
    where: {
      studentId: payload.studentId,
      academicYear: { equals: payload.academicYear, mode: 'insensitive' },
      className: { equals: payload.className, mode: 'insensitive' },
    },
  });
  if (existing) {
    throw new AppError(
      'An academic result record already exists for this student, academic year, and class.',
      409
    );
  }

  const obtained = roundMoney(payload.totalMarksObtained);
  const max = roundMoney(payload.totalMaxMarks);
  const percentage = max > 0 ? roundMoney((obtained / max) * 100) : 0;
  const grade = computeExamGrade(obtained, max);

  return prisma.studentAcademicResult.create({
    data: {
      studentId: payload.studentId,
      academicYear: payload.academicYear,
      className: payload.className,
      section: payload.section || null,
      totalMarksObtained: obtained,
      totalMaxMarks: max,
      percentage,
      grade,
      resultStatus: payload.resultStatus || 'PASSED',
      remarks: payload.remarks || null,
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
    },
  });
}

export async function updateAcademicResultAdmin(id, payload) {
  const existing = await prisma.studentAcademicResult.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Academic result record not found.', 404);
  }

  const duplicate = await prisma.studentAcademicResult.findFirst({
    where: {
      id: { not: id },
      studentId: existing.studentId,
      academicYear: { equals: payload.academicYear, mode: 'insensitive' },
      className: { equals: payload.className, mode: 'insensitive' },
    },
  });
  if (duplicate) {
    throw new AppError(
      'Another academic result already exists for this academic year and class.',
      409
    );
  }

  const obtained = roundMoney(payload.totalMarksObtained);
  const max = roundMoney(payload.totalMaxMarks);
  const percentage = max > 0 ? roundMoney((obtained / max) * 100) : 0;
  const grade = computeExamGrade(obtained, max);

  return prisma.studentAcademicResult.update({
    where: { id },
    data: {
      academicYear: payload.academicYear,
      className: payload.className,
      section: payload.section || null,
      totalMarksObtained: obtained,
      totalMaxMarks: max,
      percentage,
      grade,
      resultStatus: payload.resultStatus || existing.resultStatus,
      remarks: payload.remarks || null,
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
    },
  });
}

export async function deleteAcademicResultAdmin(id) {
  const existing = await prisma.studentAcademicResult.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Academic result record not found.', 404);
  }
  await prisma.studentAcademicResult.delete({ where: { id } });
  return { id };
}

export async function getStudentMultiYearResults(studentId) {
  const [student, yearlyHistory, currentExamResults] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        studentCode: true,
        rollNumber: true,
        firstName: true,
        lastName: true,
        className: true,
        section: true,
        academicYear: true,
      },
    }),
    prisma.studentAcademicResult.findMany({
      where: { studentId },
      orderBy: [{ academicYear: 'asc' }, { className: 'asc' }],
    }),
    prisma.examResult.findMany({
      where: { studentId },
      select: { marksObtained: true, maxMarks: true },
    }),
  ]);

  if (!student) {
    throw new AppError('Student profile not found.', 404);
  }

  let currentObtained = 0;
  let currentMax = 0;
  for (const r of currentExamResults) {
    currentObtained += Number(r.marksObtained || 0);
    currentMax += Number(r.maxMarks || 0);
  }

  const hasCurrentResults = currentExamResults.length > 0 && currentMax > 0;
  const currentPercentage = hasCurrentResults
    ? roundMoney((currentObtained / currentMax) * 100)
    : 0;

  const currentYearComputed = {
    academicYear: student.academicYear,
    className: student.className,
    section: student.section,
    assessmentsCount: currentExamResults.length,
    totalMarksObtained: roundMoney(currentObtained),
    totalMaxMarks: roundMoney(currentMax),
    percentage: currentPercentage,
    grade: hasCurrentResults ? computeExamGrade(currentObtained, currentMax) : '—',
    resultStatus: hasCurrentResults ? 'IN_PROGRESS' : 'NO_MARKS_YET',
  };

  const percentageSamples = yearlyHistory.map((row) => Number(row.percentage || 0));
  if (hasCurrentResults) {
    percentageSamples.push(currentPercentage);
  }

  const cumulativePercentage =
    percentageSamples.length > 0
      ? roundMoney(
          percentageSamples.reduce((acc, v) => acc + v, 0) / percentageSamples.length
        )
      : 0;

  const cumulativeGrade =
    percentageSamples.length > 0 ? computeExamGrade(cumulativePercentage, 100) : '—';

  return {
    student,
    yearlyHistory,
    currentYearComputed,
    cumulativePercentage,
    cumulativeGrade,
    totalYearsCount: yearlyHistory.length + (hasCurrentResults ? 1 : 0),
  };
}
