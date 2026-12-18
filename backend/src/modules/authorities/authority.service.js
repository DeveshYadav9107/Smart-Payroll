import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { deleteObject, uploadBuffer } from '../../config/storage.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { isSameClassSection } from '../../utils/classSection.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';

const PHOTO_MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

async function serializeAuthority(item) {
  const photoUrl = await signOptionalObjectUrl(item.photoKey, 300);
  return {
    ...item,
    photoUrl,
  };
}

export async function listAdminAuthorities() {
  const rows = await prisma.schoolAuthority.findMany({
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return Promise.all(rows.map(serializeAuthority));
}

export async function createAuthorityAdmin(payload) {
  const created = await prisma.schoolAuthority.create({
    data: {
      name: payload.name,
      roleBadge: payload.roleBadge.toUpperCase(),
      designation: payload.designation,
      department: payload.department || null,
      email: payload.email || null,
      phone: payload.phone || null,
      officeHours: payload.officeHours || null,
      displayOrder: payload.displayOrder ?? 0,
      isActive: payload.isActive !== false,
    },
  });
  return serializeAuthority(created);
}

export async function updateAuthorityAdmin(id, payload) {
  const existing = await prisma.schoolAuthority.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('School authority record not found.', 404);
  }

  const updated = await prisma.schoolAuthority.update({
    where: { id },
    data: {
      name: payload.name,
      roleBadge: payload.roleBadge.toUpperCase(),
      designation: payload.designation,
      department: payload.department || null,
      email: payload.email || null,
      phone: payload.phone || null,
      officeHours: payload.officeHours || null,
      displayOrder: payload.displayOrder ?? 0,
      isActive: payload.isActive !== false,
    },
  });

  return serializeAuthority(updated);
}

export async function uploadAuthorityPhotoAdmin(id, file) {
  if (!file) {
    throw new AppError('Please attach a PNG, JPEG, or WEBP photo (max 3 MB).', 400);
  }
  const ext = PHOTO_MIME_TO_EXT[file.mimetype];
  if (!ext) {
    throw new AppError('Unsupported photo format. Allowed types: PNG, JPEG, WEBP.', 400);
  }

  const existing = await prisma.schoolAuthority.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('School authority record not found.', 404);
  }

  const newKey = `authorities/${id}/${crypto.randomUUID()}.${ext}`;
  await uploadBuffer({
    buffer: file.buffer,
    key: newKey,
    contentType: file.mimetype,
    metadata: { authorityId: id, originalName: file.originalname || 'authority-photo' },
  });

  const updated = await prisma.schoolAuthority.update({
    where: { id },
    data: { photoKey: newKey },
  });

  if (existing.photoKey && existing.photoKey !== newKey) {
    try {
      await deleteObject(existing.photoKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Old Authority Photo]', err.message);
    }
  }

  return serializeAuthority(updated);
}

export async function deleteAuthorityAdmin(id) {
  const existing = await prisma.schoolAuthority.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('School authority record not found.', 404);
  }

  if (existing.photoKey) {
    try {
      await deleteObject(existing.photoKey);
    } catch (err) {
      console.warn('[Storage Warning - Delete Authority Photo]', err.message);
    }
  }

  await prisma.schoolAuthority.delete({ where: { id } });
  return { id };
}

export async function listActiveAuthoritiesPublic() {
  const rows = await prisma.schoolAuthority.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return Promise.all(rows.map(serializeAuthority));
}

/**
 * STUDENT-scoped directory lookup:
 * Strictly uses req.user.id to resolve student's class & section and returns:
 * 1) Active School Authorities
 * 2) Safe public details of Teachers actively assigned to that exact class & section
 */
export async function getStudentAuthoritiesAndTeachers(studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true, className: true, section: true, academicYear: true },
  });
  if (!student) {
    throw new AppError('Student profile not found.', 404);
  }

  const [authorities, allActiveAssignments] = await Promise.all([
    listActiveAuthoritiesPublic(),
    prisma.teacherSubjectAssignment.findMany({
      where: {
        isActive: true,
        employee: { isActive: true },
      },
      include: {
        employee: {
          select: {
            id: true,
            staffId: true,
            firstName: true,
            lastName: true,
            designation: true,
            employeeRole: true,
            email: true,
            phone: true,
            photoKey: true,
            department: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: [{ subject: 'asc' }],
    }),
  ]);

  const assignments = allActiveAssignments.filter((row) =>
    isSameClassSection(row, student)
  );

  const teacherMap = new Map();
  for (const row of assignments) {
    const emp = row.employee;
    if (!emp) continue;

    if (!teacherMap.has(emp.id)) {
      teacherMap.set(emp.id, {
        employeeId: emp.id,
        name: `${emp.firstName} ${emp.lastName}`.trim(),
        staffId: emp.staffId,
        designation: emp.designation || emp.employeeRole || 'Faculty',
        departmentName: emp.department?.name || 'Academics',
        subjects: [],
        email: emp.email,
        phone: emp.phone || null,
        photoKey: emp.photoKey || null,
      });
    }

    const bucket = teacherMap.get(emp.id);
    if (!bucket.subjects.some((s) => s.toLowerCase() === row.subject.toLowerCase())) {
      bucket.subjects.push(row.subject);
    }
  }

  const myTeachers = await Promise.all(
    Array.from(teacherMap.values()).map(async ({ photoKey, ...teacher }) => ({
      ...teacher,
      photoUrl: await signOptionalObjectUrl(photoKey, 300),
    }))
  );

  return {
    className: student.className,
    section: student.section,
    authorities,
    myTeachers,
  };
}
