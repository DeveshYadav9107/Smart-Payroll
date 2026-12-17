import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { assertStaffSubjectAssignment } from '../marks/marks.service.js';

export async function listStaffAnnouncements(staffId) {
  const rows = await prisma.notification.findMany({
    where: {
      OR: [{ postedByStaffId: staffId }, { isGlobal: true }, { targetRole: 'STAFF' }],
    },
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
  });

  return rows.map((row) => ({
    ...row,
    isMine: row.postedByStaffId === staffId,
  }));
}

export async function createStaffAnnouncement(
  staffId,
  { title, message, className, section, subject, category, isPinned }
) {
  const assignment = await assertStaffSubjectAssignment(
    staffId,
    { className, section, subject },
    'You are only authorized to post announcements for your assigned class/subject.'
  );

  const staff = await prisma.employee.findUnique({
    where: { id: staffId },
    select: { firstName: true, lastName: true },
  });

  const postedByName = staff
    ? `${staff.firstName} ${staff.lastName}`.trim()
    : 'Faculty Member';

  const created = await prisma.notification.create({
    data: {
      title,
      message,
      category: category || 'GENERAL',
      targetRole: 'STUDENT',
      targetClass: assignment.className,
      targetSubject: assignment.subject,
      isGlobal: false,
      isPinned: Boolean(isPinned),
      postedByRole: 'STAFF',
      postedByStaffId: staffId,
      postedByName,
    },
  });

  return {
    ...created,
    isMine: true,
  };
}

export async function deleteStaffAnnouncement(staffId, id) {
  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Announcement not found.', 404);
  }
  if (existing.postedByStaffId !== staffId) {
    throw new AppError('Access denied. You can only delete your own announcements.', 403);
  }

  await prisma.notification.delete({ where: { id } });
  return { id };
}
