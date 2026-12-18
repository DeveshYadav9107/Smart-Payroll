import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { deleteObject, uploadBuffer } from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { hashPassword } from '../../utils/hash.js';
import { assertIdentifiersGloballyUnique } from '../../utils/identifierCheck.js';
import { generateNextNumber } from '../../utils/numberSeries.js';
import { getClassNameVariants, getSectionVariants } from '../../utils/classSection.js';
import { enumerateUtcDates, toUtcDateOnly } from '../../utils/date.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';

const PHOTO_MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export const STUDENT_SAFE_SELECT = {
  id: true,
  studentCode: true,
  rollNumber: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  authRole: true,
  className: true,
  section: true,
  academicYear: true,
  guardianName: true,
  guardianPhone: true,
  dateOfBirth: true,
  gender: true,
  address: true,
  photoKey: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

export function computeExamGrade(marksObtained, maxMarks) {
  const pct = maxMarks > 0 ? (marksObtained / maxMarks) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

export async function listStudents({
  page = 1,
  limit = 10,
  search,
  className,
  section,
  academicYear,
  isActive,
}) {
  const where = {};
  const andConditions = [];

  if (className) {
    andConditions.push({
      OR: getClassNameVariants(className).map((c) => ({
        className: { equals: c, mode: 'insensitive' },
      })),
    });
  }
  if (section) {
    andConditions.push({
      OR: getSectionVariants(section).map((s) => ({
        section: { equals: s, mode: 'insensitive' },
      })),
    });
  }
  if (academicYear) where.academicYear = academicYear;
  if (isActive === 'true') where.isActive = true;
  if (isActive === 'false') where.isActive = false;

  if (search) {
    andConditions.push({
      OR: [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { rollNumber: { contains: search, mode: 'insensitive' } },
        { studentCode: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  const skip = (page - 1) * limit;

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      select: STUDENT_SAFE_SELECT,
      orderBy: [{ className: 'asc' }, { section: 'asc' }, { rollNumber: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.student.count({ where }),
  ]);

  const withPhotos = await Promise.all(
    students.map(async (s) => ({
      ...s,
      photoUrl: await signOptionalObjectUrl(s.photoKey, 300),
    }))
  );

  return {
    students: withPhotos,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getStudentById(id) {
  const student = await prisma.student.findUnique({
    where: { id },
    select: STUDENT_SAFE_SELECT,
  });

  if (!student) {
    throw new AppError('Student not found.', 404);
  }
  const photoUrl = await signOptionalObjectUrl(student.photoKey, 300);
  return { ...student, photoUrl };
}

export async function uploadStudentPhoto(studentId, file) {
  if (!file) {
    throw new AppError('Please attach a PNG, JPEG, or WEBP photo (max 3 MB).', 400);
  }

  const ext = PHOTO_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported photo format. Allowed types: PNG, JPEG, WEBP.', 400);
  }

  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, photoKey: true },
  });
  if (!student) {
    throw new AppError('Student not found.', 404);
  }

  const newKey = `student-photos/${studentId}/${crypto.randomUUID()}.${ext}`;
  await uploadBuffer({
    buffer: file.buffer,
    key: newKey,
    contentType: file.mimetype,
    metadata: { studentId, originalName: file.originalname || 'student-photo' },
  });

  const updated = await prisma.student.update({
    where: { id: studentId },
    data: { photoKey: newKey },
    select: STUDENT_SAFE_SELECT,
  });

  if (student.photoKey && student.photoKey !== newKey) {
    try {
      await deleteObject(student.photoKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old Student Photo]', err.message);
    }
  }

  const photoUrl = await signOptionalObjectUrl(updated.photoKey, 300);
  return { ...updated, photoUrl };
}

export async function createStudent(payload) {
  const { password, studentCode, rollNumber, ...rest } = payload;
  const passwordHash = await hashPassword(password);

  return prisma.$transaction(async (tx) => {
    const resolvedStudentCode =
      studentCode ||
      (await generateNextNumber(tx, 'STUDENT', {
        fallback: {
          prefix: 'STU-',
          currentNumber: 1000,
          paddingLength: 4,
        },
      }));

    const resolvedRollNumber = rollNumber || resolvedStudentCode;

    await assertIdentifiersGloballyUnique(tx, [
      rest.email,
      resolvedStudentCode,
      resolvedRollNumber,
    ]);

    return tx.student.create({
      data: {
        ...rest,
        studentCode: resolvedStudentCode,
        rollNumber: resolvedRollNumber,
        passwordHash,
        authRole: 'STUDENT',
        isActive: true,
      },
      select: STUDENT_SAFE_SELECT,
    });
  });
}

export async function updateStudent(id, payload) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Student not found.', 404);
  }

  const { studentCode, rollNumber, ...rest } = payload;

  await assertIdentifiersGloballyUnique(
    prisma,
    [rest.email, studentCode, rollNumber].filter(Boolean),
    { excludeRole: 'STUDENT', excludeId: id }
  );

  return prisma.student.update({
    where: { id },
    data: {
      ...rest,
      ...(studentCode ? { studentCode } : {}),
      ...(rollNumber ? { rollNumber } : {}),
    },
    select: STUDENT_SAFE_SELECT,
  });
}

export async function toggleStudentStatus(id, isActive) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Student not found.', 404);
  }

  return prisma.$transaction(async (tx) => {
    const student = await tx.student.update({
      where: { id },
      data: { isActive },
      select: STUDENT_SAFE_SELECT,
    });

    if (!isActive) {
      await tx.refreshToken.updateMany({
        where: { userId: id, userRole: 'STUDENT', revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return student;
  });
}

export async function resetStudentPassword(id, { newPassword }) {
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Student not found.', 404);
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.student.update({
      where: { id },
      data: { passwordHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: id, userRole: 'STUDENT', revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { id, passwordUpdated: true };
}

export async function deleteStudent(id) {
  const existing = await prisma.student.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          feeRecords: true,
          feePayments: true,
          examResults: true,
          attendances: true,
          leaves: true,
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Student not found.', 404);
  }

  const c = existing._count;
  if (c.feeRecords + c.feePayments + c.examResults + c.attendances + c.leaves > 0) {
    throw new AppError(
      'Cannot delete student with linked fee, exam, attendance, or leave records. Please deactivate the account instead.',
      409
    );
  }

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({ where: { userId: id, userRole: 'STUDENT' } }),
    prisma.student.delete({ where: { id } }),
  ]);

  return { id };
}

// ============================================================================
// STUDENT ATTENDANCE
// ============================================================================

export async function listStudentAttendanceAdmin({
  date,
  className,
  section,
  studentId,
}) {
  const where = {};

  if (date) {
    const parsed = toUtcDateOnly(date);
    if (!parsed) throw new AppError('Invalid date filter.', 400);
    where.date = parsed;
  }
  if (studentId) where.studentId = studentId;

  const studentWhere = {};
  if (className) studentWhere.className = className;
  if (section) studentWhere.section = section;
  if (Object.keys(studentWhere).length > 0) {
    where.student = studentWhere;
  }

  return prisma.studentAttendance.findMany({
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
    orderBy: [{ date: 'desc' }, { student: { rollNumber: 'asc' } }],
  });
}

export async function bulkMarkStudentAttendance({ date, records, markedBy }) {
  const dateOnly = toUtcDateOnly(date);
  if (!dateOnly) {
    throw new AppError('Invalid attendance date.', 400);
  }

  const studentIds = Array.from(new Set(records.map((r) => r.studentId)));
  const foundCount = await prisma.student.count({
    where: { id: { in: studentIds } },
  });
  if (foundCount !== studentIds.length) {
    throw new AppError('One or more student IDs do not exist.', 400);
  }

  const results = await prisma.$transaction(
    records.map((r) =>
      prisma.studentAttendance.upsert({
        where: {
          studentId_date: {
            studentId: r.studentId,
            date: dateOnly,
          },
        },
        create: {
          studentId: r.studentId,
          date: dateOnly,
          status: r.status,
          remarks: r.remarks || null,
          markedBy,
        },
        update: {
          status: r.status,
          remarks: r.remarks ?? null,
          markedBy,
        },
      })
    )
  );

  return { count: results.length, date: dateOnly.toISOString().slice(0, 10) };
}

// ============================================================================
// TIMETABLE
// ============================================================================

async function resolveTimetableTeacher(db, employeeId, teacherName) {
  if (!employeeId) {
    return {
      employeeId: null,
      teacherName: teacherName || null,
    };
  }

  const emp = await db.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, firstName: true, lastName: true, isActive: true },
  });
  if (!emp) {
    throw new AppError('Selected teacher (employee) not found.', 404);
  }
  if (!emp.isActive) {
    throw new AppError('Selected teacher account is inactive.', 400);
  }

  const autoName = `${emp.firstName} ${emp.lastName}`.trim();
  return {
    employeeId: emp.id,
    teacherName: teacherName || autoName,
  };
}

export async function listTimetable({ className, section, dayOfWeek }) {
  const where = {};
  const andConditions = [];
  if (className) {
    andConditions.push({
      OR: getClassNameVariants(className).map((c) => ({
        className: { equals: c, mode: 'insensitive' },
      })),
    });
  }
  if (section) {
    andConditions.push({
      OR: getSectionVariants(section).map((s) => ({
        section: { equals: s, mode: 'insensitive' },
      })),
    });
  }
  if (andConditions.length > 0) where.AND = andConditions;
  if (dayOfWeek) where.dayOfWeek = dayOfWeek;

  return prisma.timetable.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
          designation: true,
          employeeRole: true,
        },
      },
    },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { dayOfWeek: 'asc' }, { periodNumber: 'asc' }],
  });
}

export async function createTimetableSlot(data) {
  const { daysOfWeek, dayOfWeek, employeeId, teacherName, ...rest } = data;
  const targetDays =
    daysOfWeek && daysOfWeek.length > 0
      ? Array.from(new Set(daysOfWeek))
      : [dayOfWeek];

  return prisma.$transaction(async (tx) => {
    const resolvedTeacher = await resolveTimetableTeacher(tx, employeeId, teacherName);

    const existingConflicts = await tx.timetable.findMany({
      where: {
        className: rest.className,
        section: rest.section,
        periodNumber: rest.periodNumber,
        dayOfWeek: { in: targetDays },
      },
      select: { dayOfWeek: true },
    });

    if (existingConflicts.length > 0) {
      const clashDays = existingConflicts.map((c) => c.dayOfWeek).join(', ');
      throw new AppError(
        `Period ${rest.periodNumber} is already assigned for ${rest.className}-${rest.section} on: ${clashDays}.`,
        409
      );
    }

    const created = [];
    for (const day of targetDays) {
      const slot = await tx.timetable.create({
        data: {
          ...rest,
          dayOfWeek: day,
          employeeId: resolvedTeacher.employeeId,
          teacherName: resolvedTeacher.teacherName,
        },
        include: {
          employee: {
            select: {
              id: true,
              staffId: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });
      created.push(slot);
    }

    return {
      slot: created[0],
      slots: created,
      createdCount: created.length,
    };
  });
}

export async function updateTimetableSlot(id, data) {
  const existing = await prisma.timetable.findUnique({ where: { id } });
  if (!existing) throw new AppError('Timetable slot not found.', 404);

  const { employeeId, teacherName, ...rest } = data;
  const resolvedTeacher = await resolveTimetableTeacher(prisma, employeeId, teacherName);

  return prisma.timetable.update({
    where: { id },
    data: {
      ...rest,
      employeeId: resolvedTeacher.employeeId,
      teacherName: resolvedTeacher.teacherName,
    },
    include: {
      employee: {
        select: {
          id: true,
          staffId: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });
}

export async function deleteTimetableSlot(id) {
  const existing = await prisma.timetable.findUnique({ where: { id } });
  if (!existing) throw new AppError('Timetable slot not found.', 404);
  await prisma.timetable.delete({ where: { id } });
  return { id };
}

// ============================================================================
// EXAMS & RESULTS
// ============================================================================

export async function listExamSchedules({ className, section, examName }) {
  const where = {};
  if (className) where.className = className;
  if (section) where.section = section;
  if (examName) where.examName = { contains: examName, mode: 'insensitive' };

  return prisma.examSchedule.findMany({
    where,
    orderBy: [{ examDate: 'asc' }, { startTime: 'asc' }],
  });
}

export async function createExamSchedule(data) {
  const examDate = toUtcDateOnly(data.examDate);
  if (!examDate) throw new AppError('Invalid exam date.', 400);
  return prisma.examSchedule.create({ data: { ...data, examDate } });
}

export async function updateExamSchedule(id, data) {
  const existing = await prisma.examSchedule.findUnique({ where: { id } });
  if (!existing) throw new AppError('Exam schedule not found.', 404);
  const examDate = toUtcDateOnly(data.examDate);
  if (!examDate) throw new AppError('Invalid exam date.', 400);
  return prisma.examSchedule.update({ where: { id }, data: { ...data, examDate } });
}

export async function deleteExamSchedule(id) {
  const existing = await prisma.examSchedule.findUnique({ where: { id } });
  if (!existing) throw new AppError('Exam schedule not found.', 404);
  await prisma.examSchedule.delete({ where: { id } });
  return { id };
}

export async function listExamResults({ examScheduleId, studentId, className, section }) {
  const where = {};
  if (examScheduleId) where.examScheduleId = examScheduleId;
  if (studentId) where.studentId = studentId;

  const studentWhere = {};
  if (className) studentWhere.className = className;
  if (section) studentWhere.section = section;
  if (Object.keys(studentWhere).length > 0) {
    where.student = studentWhere;
  }

  return prisma.examResult.findMany({
    where,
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
      examSchedule: true,
    },
    orderBy: [{ examSchedule: { examDate: 'desc' } }, { student: { rollNumber: 'asc' } }],
  });
}

export async function bulkUpsertExamResults({ examScheduleId, results }) {
  const schedule = await prisma.examSchedule.findUnique({
    where: { id: examScheduleId },
  });
  if (!schedule) {
    throw new AppError('Exam schedule not found.', 404);
  }

  for (const r of results) {
    if (r.marksObtained > schedule.maxMarks) {
      throw new AppError(
        `Marks obtained (${r.marksObtained}) cannot exceed max marks (${schedule.maxMarks}).`,
        400
      );
    }
  }

  const studentIds = Array.from(new Set(results.map((r) => r.studentId)));
  const foundCount = await prisma.student.count({
    where: { id: { in: studentIds } },
  });
  if (foundCount !== studentIds.length) {
    throw new AppError('One or more student IDs do not exist.', 400);
  }

  const saved = await prisma.$transaction(
    results.map((r) => {
      const grade = computeExamGrade(r.marksObtained, schedule.maxMarks);
      return prisma.examResult.upsert({
        where: {
          studentId_examScheduleId: {
            studentId: r.studentId,
            examScheduleId,
          },
        },
        create: {
          studentId: r.studentId,
          examScheduleId,
          marksObtained: r.marksObtained,
          maxMarks: schedule.maxMarks,
          grade,
          remarks: r.remarks || null,
        },
        update: {
          marksObtained: r.marksObtained,
          maxMarks: schedule.maxMarks,
          grade,
          remarks: r.remarks ?? null,
        },
      });
    })
  );

  return { count: saved.length, results: saved };
}

// ============================================================================
// STUDENT LEAVES
// ============================================================================

export async function listAdminStudentLeaves({ status, className, section, studentId }) {
  const where = {};
  if (status) where.status = status;
  if (studentId) where.studentId = studentId;

  const studentWhere = {};
  if (className) studentWhere.className = className;
  if (section) studentWhere.section = section;
  if (Object.keys(studentWhere).length > 0) {
    where.student = studentWhere;
  }

  return prisma.studentLeave.findMany({
    where,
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
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function reviewStudentLeave(leaveId, adminId, { status, adminRemarks }) {
  const leave = await prisma.studentLeave.findUnique({ where: { id: leaveId } });
  if (!leave) {
    throw new AppError('Student leave application not found.', 404);
  }
  if (leave.status !== 'PENDING') {
    throw new AppError('This leave application has already been reviewed.', 400);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.studentLeave.update({
      where: { id: leaveId },
      data: {
        status,
        adminRemarks: adminRemarks || null,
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

    if (status === 'APPROVED') {
      const dates = enumerateUtcDates(leave.fromDate, leave.toDate);
      for (const d of dates) {
        await tx.studentAttendance.upsert({
          where: {
            studentId_date: {
              studentId: leave.studentId,
              date: d,
            },
          },
          create: {
            studentId: leave.studentId,
            date: d,
            status: 'ON_LEAVE',
            remarks: 'Approved student leave',
            markedBy: adminId,
          },
          update: {
            status: 'ON_LEAVE',
            remarks: 'Approved student leave',
            markedBy: adminId,
          },
        });
      }
    }

    return updated;
  });
}

// ============================================================================
// NOTIFICATIONS BROADCAST
// ============================================================================

export async function listNotificationsAdmin() {
  return prisma.notification.findMany({
    include: {
      createdByAdmin: {
        select: { id: true, name: true },
      },
    },
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createNotificationAdmin(adminId, data) {
  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { name: true },
  });

  return prisma.notification.create({
    data: {
      title: data.title,
      message: data.message,
      category: data.category || 'GENERAL',
      targetRole: data.isGlobal ? null : data.targetRole || 'STUDENT',
      targetClass: data.isGlobal ? null : data.targetClass || null,
      targetSubject: data.isGlobal ? null : data.targetSubject || null,
      isGlobal: Boolean(data.isGlobal),
      isPinned: Boolean(data.isPinned),
      postedByRole: 'ADMIN',
      postedByName: admin?.name || 'School Administration',
      createdByAdminId: adminId,
    },
  });
}

export async function deleteNotificationAdmin(id) {
  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing) throw new AppError('Notification not found.', 404);
  await prisma.notification.delete({ where: { id } });
  return { id };
}
