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

function norm(value) {
  return String(value || '').trim().toLowerCase();
}

export async function getStaffActiveAssignments(staffId) {
  return prisma.teacherSubjectAssignment.findMany({
    where: {
      employeeId: staffId,
      isActive: true,
    },
    orderBy: [
      { academicYear: 'desc' },
      { className: 'asc' },
      { section: 'asc' },
      { subject: 'asc' },
    ],
  });
}

/**
 * Enforces strict backend subject-level isolation for STAFF users.
 * Reusable across both Marks Entry and Staff Announcements.
 */
export async function assertStaffSubjectAssignment(
  staffId,
  { className, section, subject },
  errorMessage = 'You are not assigned to this class/subject.'
) {
  const assignments = await getStaffActiveAssignments(staffId);
  const match = assignments.find(
    (a) =>
      norm(a.className) === norm(className) &&
      norm(a.section) === norm(section) &&
      norm(a.subject) === norm(subject)
  );

  if (!match) {
    throw new AppError(errorMessage, 403);
  }

  return match;
}

function findMatchingClassSections(assignments, className, section) {
  return assignments.filter((a) => {
    if (className && norm(a.className) !== norm(className)) return false;
    if (section && norm(a.section) !== norm(section)) return false;
    return true;
  });
}

// ============================================================================
// ADMIN TEACHER SUBJECT ASSIGNMENT CRUD
// ============================================================================

export async function listTeacherSubjectAssignments({
  employeeId,
  className,
  section,
  subject,
  academicYear,
}) {
  const where = {};
  if (employeeId) where.employeeId = employeeId;
  if (className) where.className = { equals: className, mode: 'insensitive' };
  if (section) where.section = { equals: section, mode: 'insensitive' };
  if (subject) where.subject = { contains: subject, mode: 'insensitive' };
  if (academicYear) where.academicYear = academicYear;

  return prisma.teacherSubjectAssignment.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          employeeRole: true,
          isActive: true,
        },
      },
    },
    orderBy: [{ academicYear: 'desc' }, { className: 'asc' }, { section: 'asc' }, { subject: 'asc' }],
  });
}

export async function createTeacherSubjectAssignment({
  employeeId,
  className,
  section,
  subject,
  academicYear,
}) {
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, firstName: true, lastName: true, staffId: true, isActive: true },
  });
  if (!employee) {
    throw new AppError('Teacher (employee) not found.', 404);
  }

  const existing = await prisma.teacherSubjectAssignment.findFirst({
    where: {
      employeeId,
      className: { equals: className, mode: 'insensitive' },
      section: { equals: section, mode: 'insensitive' },
      subject: { equals: subject, mode: 'insensitive' },
      academicYear: { equals: academicYear, mode: 'insensitive' },
    },
  });

  if (existing) {
    throw new AppError(
      'This teacher is already assigned to this class, section, and subject for the selected academic year.',
      409
    );
  }

  return prisma.teacherSubjectAssignment.create({
    data: {
      employeeId,
      className,
      section,
      subject,
      academicYear,
      isActive: true,
    },
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          email: true,
          designation: true,
          employeeRole: true,
          isActive: true,
        },
      },
    },
  });
}

export async function deleteTeacherSubjectAssignment(id) {
  const existing = await prisma.teacherSubjectAssignment.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Teacher subject assignment not found.', 404);
  }
  await prisma.teacherSubjectAssignment.delete({ where: { id } });
  return { id };
}

// ============================================================================
// STAFF STRICT ASSIGNED-ONLY MARKS OPERATIONS
// ============================================================================

export async function listStaffClassSections(staffId) {
  const assignments = await getStaffActiveAssignments(staffId);
  const bucketMap = new Map();

  for (const a of assignments) {
    const key = `${norm(a.className)}::${norm(a.section)}`;
    if (!bucketMap.has(key)) {
      bucketMap.set(key, {
        className: a.className,
        section: a.section,
        subjects: [],
      });
    }
    const bucket = bucketMap.get(key);
    if (!bucket.subjects.some((s) => norm(s) === norm(a.subject))) {
      bucket.subjects.push(a.subject);
    }
  }

  return Array.from(bucketMap.values());
}

export async function listStaffSafeStudents(staffId, { className, section }) {
  const assignments = await getStaffActiveAssignments(staffId);
  if (assignments.length === 0) {
    if (className || section) {
      throw new AppError('You are not assigned to any class/section.', 403);
    }
    return [];
  }

  const matched = findMatchingClassSections(assignments, className, section);
  if (matched.length === 0) {
    throw new AppError('You are not assigned to this class/section.', 403);
  }

  const uniquePairs = Array.from(
    new Map(matched.map((a) => [`${norm(a.className)}::${norm(a.section)}`, a])).values()
  );

  return prisma.student.findMany({
    where: {
      isActive: true,
      OR: uniquePairs.map((p) => ({
        className: { equals: p.className, mode: 'insensitive' },
        section: { equals: p.section, mode: 'insensitive' },
      })),
    },
    select: STAFF_SAFE_STUDENT_SELECT,
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { rollNumber: 'asc' }],
  });
}

export async function listStaffSubjectExams(staffId, { className, section, examName }) {
  const assignments = await getStaffActiveAssignments(staffId);
  if (assignments.length === 0) {
    return [];
  }

  const matchingAssignments = findMatchingClassSections(assignments, className, section);
  if ((className || section) && matchingAssignments.length === 0) {
    throw new AppError('You are not assigned to this class/section.', 403);
  }

  const targetAssignments = matchingAssignments.length > 0 ? matchingAssignments : assignments;

  const where = {
    OR: targetAssignments.map((a) => ({
      className: { equals: a.className, mode: 'insensitive' },
      section: { equals: a.section, mode: 'insensitive' },
      subject: { equals: a.subject, mode: 'insensitive' },
    })),
  };
  if (examName) {
    where.examName = { contains: examName, mode: 'insensitive' };
  }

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
  const assignment = await assertStaffSubjectAssignment(
    staffId,
    {
      className: payload.className,
      section: payload.section,
      subject: payload.subject,
    },
    'You are only authorized to add exams/marks for your assigned subjects.'
  );

  const examDate = toUtcDateOnly(payload.examDate);
  if (!examDate) {
    throw new AppError('Invalid exam date.', 400);
  }

  return prisma.examSchedule.create({
    data: {
      examName: payload.examName,
      className: assignment.className,
      section: assignment.section,
      subject: assignment.subject,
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

export async function getStaffMarksEntries(staffId, examScheduleId) {
  const schedule = await prisma.examSchedule.findUnique({
    where: { id: examScheduleId },
  });
  if (!schedule) {
    throw new AppError('Subject exam schedule not found.', 404);
  }

  await assertStaffSubjectAssignment(
    staffId,
    {
      className: schedule.className,
      section: schedule.section,
      subject: schedule.subject,
    },
    'You are not assigned to this class/subject.'
  );

  const [students, results] = await Promise.all([
    prisma.student.findMany({
      where: {
        isActive: true,
        className: { equals: schedule.className, mode: 'insensitive' },
        section: { equals: schedule.section, mode: 'insensitive' },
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

  await assertStaffSubjectAssignment(
    staffId,
    {
      className: schedule.className,
      section: schedule.section,
      subject: schedule.subject,
    },
    'You are not assigned to this class/subject.'
  );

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
      className: { equals: schedule.className, mode: 'insensitive' },
      section: { equals: schedule.section, mode: 'insensitive' },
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
