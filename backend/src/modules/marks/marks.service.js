import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { roundMoney, toUtcDateOnly } from '../../utils/date.js';
import { computeExamGrade } from '../students/adminStudent.service.js';

const STAFF_SAFE_STUDENT_SELECT = {
  id: true,
  studentCode: true,
  rollNumber: true,
  firstName: true,
  lastName: true,
  className: true,
  section: true,
};

export async function listStaffClassSections() {
  const rows = await prisma.student.findMany({
    where: { isActive: true },
    select: { className: true, section: true },
    distinct: ['className', 'section'],
    orderBy: [{ className: 'asc' }, { section: 'asc' }],
  });
  return rows;
}

export async function listStaffSafeStudents({ className, section }) {
  const where = { isActive: true };
  if (className) where.className = className;
  if (section) where.section = section;

  return prisma.student.findMany({
    where,
    select: STAFF_SAFE_STUDENT_SELECT,
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { rollNumber: 'asc' }],
  });
}

export async function listStaffSubjectExams({ className, section, examName }) {
  const where = {};
  if (className) where.className = className;
  if (section) where.section = section;
  if (examName) where.examName = { contains: examName, mode: 'insensitive' };

  return prisma.examSchedule.findMany({
    where,
    include: {
      _count: {
        select: { results: true },
      },
    },
    orderBy: [{ examDate: 'desc' }, { subject: 'asc' }],
  });
}

export async function createStaffSubjectExam(staffId, payload) {
  const examDate = toUtcDateOnly(payload.examDate);
  if (!examDate) {
    throw new AppError('Invalid exam date.', 400);
  }

  return prisma.examSchedule.create({
    data: {
      examName: payload.examName,
      className: payload.className,
      section: payload.section,
      subject: payload.subject,
      examDate,
      startTime: payload.startTime || '09:00',
      endTime: payload.endTime || '12:00',
      maxMarks: roundMoney(payload.maxMarks),
      roomNumber: payload.roomNumber || null,
      createdByStaffId: staffId,
    },
    include: {
      _count: {
        select: { results: true },
      },
    },
  });
}

export async function getStaffMarksEntries(examScheduleId) {
  const schedule = await prisma.examSchedule.findUnique({
    where: { id: examScheduleId },
  });
  if (!schedule) {
    throw new AppError('Subject exam schedule not found.', 404);
  }

  const [students, results] = await Promise.all([
    prisma.student.findMany({
      where: {
        isActive: true,
        className: schedule.className,
        section: schedule.section,
      },
      select: STAFF_SAFE_STUDENT_SELECT,
      orderBy: [{ rollNumber: 'asc' }],
    }),
    prisma.examResult.findMany({
      where: { examScheduleId },
    }),
  ]);

  const resultMap = new Map(results.map((r) => [r.studentId, r]));

  const merged = students.map((stu) => {
    const existing = resultMap.get(stu.id);
    return {
      ...stu,
      marksObtained: existing ? existing.marksObtained : null,
      maxMarks: schedule.maxMarks,
      grade: existing?.grade || null,
      remarks: existing?.remarks || '',
      enteredByName: existing?.enteredByName || null,
      updatedAt: existing?.updatedAt || null,
    };
  });

  return {
    schedule,
    students: merged,
  };
}

export async function bulkUpsertStaffMarks(staffId, { examScheduleId, entries }) {
  const [schedule, staff] = await Promise.all([
    prisma.examSchedule.findUnique({ where: { id: examScheduleId } }),
    prisma.employee.findUnique({
      where: { id: staffId },
      select: { firstName: true, lastName: true },
    }),
  ]);

  if (!schedule) {
    throw new AppError('Subject exam schedule not found.', 404);
  }

  for (const item of entries) {
    if (Number(item.marksObtained) > Number(schedule.maxMarks)) {
      throw new AppError(
        `Marks obtained (${item.marksObtained}) cannot exceed maximum marks (${schedule.maxMarks}).`,
        400
      );
    }
  }

  const studentIds = Array.from(new Set(entries.map((e) => e.studentId)));
  const validStudentsCount = await prisma.student.count({
    where: {
      id: { in: studentIds },
      className: schedule.className,
      section: schedule.section,
    },
  });

  if (validStudentsCount !== studentIds.length) {
    throw new AppError(
      `One or more students do not belong to Class ${schedule.className}-${schedule.section}.`,
      400
    );
  }

  const enteredByName = staff
    ? `${staff.firstName} ${staff.lastName}`.trim()
    : 'Faculty Member';

  const saved = await prisma.$transaction(
    entries.map((item) => {
      const obtained = roundMoney(item.marksObtained);
      const grade = computeExamGrade(obtained, schedule.maxMarks);

      return prisma.examResult.upsert({
        where: {
          studentId_examScheduleId: {
            studentId: item.studentId,
            examScheduleId,
          },
        },
        create: {
          studentId: item.studentId,
          examScheduleId,
          marksObtained: obtained,
          maxMarks: schedule.maxMarks,
          grade,
          remarks: item.remarks || null,
          enteredByStaffId: staffId,
          enteredByName,
        },
        update: {
          marksObtained: obtained,
          maxMarks: schedule.maxMarks,
          grade,
          remarks: item.remarks ?? null,
          enteredByStaffId: staffId,
          enteredByName,
        },
      });
    })
  );

  return { count: saved.length, results: saved };
}

// ============================================================================
// STUDENT MY MARKS VIEW
// ============================================================================

export async function getStudentMarksSummary(studentId) {
  const rows = await prisma.examResult.findMany({
    where: { studentId },
    include: {
      examSchedule: true,
    },
    orderBy: [{ examSchedule: { examDate: 'desc' } }, { updatedAt: 'desc' }],
  });

  const marks = rows.map((r) => {
    const obtained = roundMoney(r.marksObtained);
    const max = roundMoney(r.maxMarks);
    const percentage = max > 0 ? roundMoney((obtained / max) * 100) : 0;
    return {
      id: r.id,
      examScheduleId: r.examScheduleId,
      examName: r.examSchedule?.examName || 'Assessment',
      subject: r.examSchedule?.subject || 'Subject',
      examDate: r.examSchedule?.examDate || r.createdAt,
      marksObtained: obtained,
      maxMarks: max,
      percentage,
      grade: r.grade || computeExamGrade(obtained, max),
      remarks: r.remarks || '',
      enteredByName: r.enteredByName || 'Administration',
    };
  });

  const subjectMap = new Map();
  const examMap = new Map();
  let totalObtained = 0;
  let totalMax = 0;

  for (const m of marks) {
    totalObtained += m.marksObtained;
    totalMax += m.maxMarks;

    if (!subjectMap.has(m.subject)) {
      subjectMap.set(m.subject, {
        subject: m.subject,
        assessmentsCount: 0,
        totalObtained: 0,
        totalMax: 0,
        latestGrade: m.grade,
      });
    }
    const subBucket = subjectMap.get(m.subject);
    subBucket.assessmentsCount += 1;
    subBucket.totalObtained = roundMoney(subBucket.totalObtained + m.marksObtained);
    subBucket.totalMax = roundMoney(subBucket.totalMax + m.maxMarks);

    if (!examMap.has(m.examName)) {
      examMap.set(m.examName, {
        examName: m.examName,
        subjects: [],
        totalObtained: 0,
        totalMax: 0,
      });
    }
    const examBucket = examMap.get(m.examName);
    examBucket.subjects.push(m);
    examBucket.totalObtained = roundMoney(examBucket.totalObtained + m.marksObtained);
    examBucket.totalMax = roundMoney(examBucket.totalMax + m.maxMarks);
  }

  const bySubject = Array.from(subjectMap.values()).map((s) => ({
    ...s,
    averagePercentage: s.totalMax > 0 ? roundMoney((s.totalObtained / s.totalMax) * 100) : 0,
  }));

  const byExam = Array.from(examMap.values()).map((e) => ({
    ...e,
    percentage: e.totalMax > 0 ? roundMoney((e.totalObtained / e.totalMax) * 100) : 0,
  }));

  const overallPercentage =
    totalMax > 0 ? roundMoney((totalObtained / totalMax) * 100) : 0;

  return {
    marks,
    bySubject,
    byExam,
    overallSummary: {
      totalSubjects: bySubject.length,
      totalAssessments: marks.length,
      totalObtained: roundMoney(totalObtained),
      totalMax: roundMoney(totalMax),
      overallPercentage,
      overallGrade: marks.length > 0 ? computeExamGrade(totalObtained, totalMax) : '—',
    },
  };
}
