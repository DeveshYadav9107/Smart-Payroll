import { prisma } from '../../config/prisma.js';
import { sendEmail } from '../../config/mailer.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { hashPassword } from '../../utils/hash.js';

const CREDENTIALS_SELECT = {
  id: true,
  staffId: true,
  firstName: true,
  lastName: true,
  email: true,
  employeeRole: true,
  isVerified: true,
  isActive: true,
  department: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
};

export async function listStaffCredentials({ search, isVerified, isActive }) {
  const where = {};

  if (isVerified === 'true') where.isVerified = true;
  if (isVerified === 'false') where.isVerified = false;
  if (isActive === 'true') where.isActive = true;
  if (isActive === 'false') where.isActive = false;

  if (search) {
    where.OR = [
      { staffId: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  return prisma.employee.findMany({
    where,
    select: CREDENTIALS_SELECT,
    orderBy: [{ isVerified: 'asc' }, { firstName: 'asc' }],
  });
}

export async function resetStaffPassword(id, { newPassword, notifyByEmail = true }) {
  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) {
    throw new AppError('Staff account not found.', 404);
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.employee.update({
      where: { id },
      data: { passwordHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: id, userRole: 'STAFF', revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  let emailSent = false;
  let emailStatusMessage = 'Email notification skipped.';

  if (notifyByEmail) {
    try {
      await sendEmail({
        to: employee.email,
        subject: 'Smart-Payroll Password Updated by Administrator',
        text: `Hello ${employee.firstName},\n\nYour Smart-Payroll staff portal password was reset by an administrator. If you did not expect this change, please contact administration.\n\nStaff ID: ${employee.staffId}`,
        html: `<p>Hello ${employee.firstName},</p><p>Your Smart-Payroll staff portal password was reset by an administrator.</p><p><strong>Staff ID:</strong> ${employee.staffId}</p>`,
      });
      emailSent = true;
      emailStatusMessage = 'Notification email sent.';
    } catch (err) {
      emailStatusMessage = `Password reset succeeded, but email notification could not be sent (${err.message}).`;
    }
  }

  return {
    id: employee.id,
    staffId: employee.staffId,
    passwordUpdated: true,
    emailSent,
    emailStatusMessage,
  };
}

export async function updateStaffId(id, { staffId }) {
  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) {
    throw new AppError('Staff account not found.', 404);
  }

  const duplicate = await prisma.employee.findFirst({
    where: {
      staffId,
      id: { not: id },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError(`Staff ID '${staffId}' is already assigned to another employee.`, 409);
  }

  return prisma.employee.update({
    where: { id },
    data: { staffId },
    select: CREDENTIALS_SELECT,
  });
}

export async function verifyStaffAccount(id) {
  const employee = await prisma.employee.findUnique({ where: { id } });
  if (!employee) {
    throw new AppError('Staff account not found.', 404);
  }

  return prisma.employee.update({
    where: { id },
    data: { isVerified: true },
    select: CREDENTIALS_SELECT,
  });
}
