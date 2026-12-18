import { prisma } from '../../config/prisma.js';
import { sendEmail } from '../../config/mailer.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { signOptionalObjectUrl } from '../payments/payment.service.js';
import { comparePassword, hashPassword, sha256Hash } from '../../utils/hash.js';
import {
  getTokenExpiryDate,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt.js';
import { generateOtp, getOtpExpiryDate } from '../../utils/otp.js';

export const REFRESH_COOKIE_NAME = 'sp_refresh_token';
const MAX_OTP_ATTEMPTS = 3;
const OTP_EXPIRY_MINUTES = 5;

export function isMobileClient(req) {
  return String(req.headers['x-client-type'] || '').toLowerCase() === 'mobile';
}

export function getRefreshCookieOptions(expiresAt) {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

export function clearRefreshCookie(res) {
  const opts = getRefreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path,
  });
}

function formatAdminProfile(admin) {
  return {
    id: admin.id,
    userId: admin.email,
    role: 'ADMIN',
    name: admin.name,
    email: admin.email,
    phone: admin.phone,
    isActive: admin.isActive,
  };
}

async function formatStaffProfile(employee) {
  const photoUrl = await signOptionalObjectUrl(employee.photoKey, 300);
  return {
    id: employee.id,
    userId: employee.staffId,
    role: 'STAFF',
    staffId: employee.staffId,
    name: `${employee.firstName} ${employee.lastName}`.trim(),
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone,
    employeeRole: employee.employeeRole,
    designation: employee.designation,
    department: employee.department
      ? { id: employee.department.id, name: employee.department.name, code: employee.department.code }
      : null,
    photoKey: employee.photoKey || null,
    photoUrl,
    isVerified: employee.isVerified,
    isActive: employee.isActive,
  };
}

async function formatStudentProfile(student) {
  const photoUrl = await signOptionalObjectUrl(student.photoKey, 300);
  return {
    id: student.id,
    userId: student.studentCode || student.rollNumber,
    role: 'STUDENT',
    studentCode: student.studentCode,
    rollNumber: student.rollNumber,
    name: `${student.firstName} ${student.lastName}`.trim(),
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    phone: student.phone,
    className: student.className,
    section: student.section,
    academicYear: student.academicYear,
    photoKey: student.photoKey || null,
    photoUrl,
    isActive: student.isActive,
  };
}

async function fetchFormattedProfile(userId, role) {
  if (role === 'ADMIN') {
    const admin = await prisma.admin.findUnique({ where: { id: userId } });
    return admin && admin.isActive ? formatAdminProfile(admin) : null;
  }

  if (role === 'STAFF') {
    const employee = await prisma.employee.findUnique({
      where: { id: userId },
      include: { department: { select: { id: true, name: true, code: true } } },
    });
    return employee && employee.isActive && employee.isVerified
      ? await formatStaffProfile(employee)
      : null;
  }

  if (role === 'STUDENT') {
    const student = await prisma.student.findUnique({ where: { id: userId } });
    return student && student.isActive ? await formatStudentProfile(student) : null;
  }

  return null;
}

async function issueSessionTokens({ userId, role, email, deviceInfo }) {
  const accessToken = signAccessToken({ sub: userId, role, email });
  const refreshToken = signRefreshToken({ sub: userId, role, email });
  const expiresAt = getTokenExpiryDate(refreshToken);

  await prisma.refreshToken.create({
    data: {
      tokenHash: sha256Hash(refreshToken),
      userId,
      userRole: role,
      deviceInfo: deviceInfo || null,
      expiresAt,
    },
  });

  return { accessToken, refreshToken, expiresAt };
}

async function createAndSendOtp({ email, userRole, subject, introText }) {
  const otp = generateOtp(6);
  const otpHash = sha256Hash(otp);
  const expiresAt = getOtpExpiryDate(OTP_EXPIRY_MINUTES);

  await prisma.$transaction([
    prisma.passwordOtp.updateMany({
      where: { identifier: email, userRole, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordOtp.create({
      data: {
        identifier: email,
        userRole,
        otpHash,
        attempts: 0,
        expiresAt,
      },
    }),
  ]);

  await sendEmail({
    to: email,
    subject,
    text: `${introText}\n\nYour 6-digit OTP is: ${otp}\nThis code expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    html: `<p>${introText}</p><p>Your 6-digit OTP is: <strong>${otp}</strong></p><p>This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>`,
  });
}

async function verifyOtpOrThrow({ email, userRole, otp }) {
  const record = await prisma.passwordOtp.findFirst({
    where: {
      identifier: email,
      userRole,
      usedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) {
    throw new AppError('No active OTP found. Please request a new OTP.', 400);
  }

  if (record.expiresAt < new Date()) {
    await prisma.passwordOtp.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });
    throw new AppError('OTP has expired. Please request a new OTP.', 400);
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    await prisma.passwordOtp.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });
    throw new AppError('Maximum OTP attempts exceeded. Please request a new OTP.', 400);
  }

  const incomingHash = sha256Hash(otp);
  if (incomingHash !== record.otpHash) {
    const nextAttempts = record.attempts + 1;
    await prisma.passwordOtp.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= MAX_OTP_ATTEMPTS ? { usedAt: new Date() } : {}),
      },
    });

    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      throw new AppError(
        'Invalid OTP. Maximum attempts reached and OTP has been invalidated.',
        400
      );
    }

    throw new AppError(
      `Invalid OTP. ${MAX_OTP_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
      400
    );
  }

  return record;
}

export async function loginUnified({ identifier, password, deviceInfo }) {
  const cleanIdentifier = String(identifier || '').trim();

  const [admin, employee, student] = await Promise.all([
    prisma.admin.findFirst({
      where: {
        email: { equals: cleanIdentifier, mode: 'insensitive' },
      },
    }),
    prisma.employee.findFirst({
      where: {
        OR: [
          { staffId: { equals: cleanIdentifier, mode: 'insensitive' } },
          { email: { equals: cleanIdentifier, mode: 'insensitive' } },
        ],
      },
      include: { department: { select: { id: true, name: true, code: true } } },
    }),
    prisma.student.findFirst({
      where: {
        OR: [
          { studentCode: { equals: cleanIdentifier, mode: 'insensitive' } },
          { rollNumber: { equals: cleanIdentifier, mode: 'insensitive' } },
          { email: { equals: cleanIdentifier, mode: 'insensitive' } },
        ],
      },
    }),
  ]);

  const candidates = [
    admin ? { role: 'ADMIN', record: admin } : null,
    employee ? { role: 'STAFF', record: employee } : null,
    student ? { role: 'STUDENT', record: student } : null,
  ].filter(Boolean);

  let matchedCandidate = null;
  for (const candidate of candidates) {
    // Verify password across candidate(s) before checking account status to prevent user enumeration.
    // eslint-disable-next-line no-await-in-loop
    const isMatch = await comparePassword(password, candidate.record.passwordHash);
    if (isMatch) {
      matchedCandidate = candidate;
      break;
    }
  }

  if (!matchedCandidate) {
    throw new AppError('Invalid User ID or password.', 401);
  }

  const { role, record } = matchedCandidate;

  if (!record.isActive) {
    throw new AppError(
      'Your account has been deactivated. Please contact school administration.',
      403
    );
  }

  if (role === 'STAFF' && !record.isVerified) {
    throw new AppError(
      'Your account is not verified yet. Please contact school administration.',
      403
    );
  }

  const tokens = await issueSessionTokens({
    userId: record.id,
    role,
    email: record.email,
    deviceInfo,
  });

  const formattedUser =
    role === 'ADMIN'
      ? formatAdminProfile(record)
      : role === 'STAFF'
        ? await formatStaffProfile(record)
        : await formatStudentProfile(record);

  return {
    ...tokens,
    user: formattedUser,
  };
}

export async function loginAdmin({ email, password, deviceInfo }) {
  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin || !admin.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await comparePassword(password, admin.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const tokens = await issueSessionTokens({
    userId: admin.id,
    role: 'ADMIN',
    email: admin.email,
    deviceInfo,
  });

  return {
    ...tokens,
    user: formatAdminProfile(admin),
  };
}

export async function registerStaff(payload) {
  const { firstName, lastName, email, phone, staffId, employeeRole, designation, password } =
    payload;

  const existingByEmail = await prisma.employee.findUnique({ where: { email } });
  if (existingByEmail && existingByEmail.isVerified) {
    throw new AppError('A verified staff account with this email already exists.', 409);
  }

  const resolvedStaffId =
    staffId || existingByEmail?.staffId || `STF-${Date.now().toString().slice(-6)}${generateOtp(2)}`;

  if (!existingByEmail) {
    const existingByStaffId = await prisma.employee.findUnique({
      where: { staffId: resolvedStaffId },
    });
    if (existingByStaffId) {
      throw new AppError('This Staff ID is already registered.', 409);
    }
  }

  const department = await prisma.department.upsert({
    where: { code: 'GENERAL' },
    update: {},
    create: {
      name: 'General Administration',
      code: 'GENERAL',
      description: 'Default department for self-registered staff.',
      isActive: true,
    },
  });

  const passwordHash = await hashPassword(password);

  if (existingByEmail && !existingByEmail.isVerified) {
    await prisma.employee.update({
      where: { id: existingByEmail.id },
      data: {
        firstName,
        lastName,
        phone: phone ?? existingByEmail.phone,
        employeeRole,
        designation: designation ?? existingByEmail.designation,
        passwordHash,
      },
    });
  } else {
    await prisma.employee.create({
      data: {
        staffId: resolvedStaffId,
        firstName,
        lastName,
        email,
        phone: phone || null,
        passwordHash,
        authRole: 'STAFF',
        employeeRole,
        departmentId: department.id,
        designation: designation || null,
        dateOfJoining: new Date(),
        baseSalary: 0,
        isVerified: false,
        isActive: true,
      },
    });
  }

  try {
    await createAndSendOtp({
      email,
      userRole: 'STAFF',
      subject: 'Smart-Payroll Staff Account Verification OTP',
      introText: `Hello ${firstName}, complete your Smart-Payroll staff registration using the OTP below.`,
    });
  } catch (err) {
    console.error('[Mailer Error - Staff Register]', err.message);
    throw new AppError('Unable to send verification OTP email. Please check SMTP configuration.', 502);
  }

  return {
    email,
    staffId: resolvedStaffId,
    otpExpiresInMinutes: OTP_EXPIRY_MINUTES,
  };
}

export async function verifyStaffOtp({ email, otp }) {
  const employee = await prisma.employee.findUnique({ where: { email } });
  if (!employee) {
    throw new AppError('Staff account not found.', 404);
  }

  if (employee.isVerified) {
    return { verified: true, email: employee.email, alreadyVerified: true };
  }

  const otpRecord = await verifyOtpOrThrow({
    email: employee.email,
    userRole: 'STAFF',
    otp,
  });

  await prisma.$transaction([
    prisma.passwordOtp.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    }),
    prisma.employee.update({
      where: { id: employee.id },
      data: { isVerified: true, isActive: true },
    }),
  ]);

  return {
    verified: true,
    email: employee.email,
    staffId: employee.staffId,
  };
}

export async function loginStaff({ identifier, password, deviceInfo }) {
  const normalizedEmail = identifier.toLowerCase();
  const employee = await prisma.employee.findFirst({
    where: {
      OR: [{ email: normalizedEmail }, { staffId: identifier }],
    },
    include: { department: { select: { id: true, name: true, code: true } } },
  });

  if (!employee || !employee.isActive) {
    throw new AppError('Invalid credentials.', 401);
  }

  const isMatch = await comparePassword(password, employee.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid credentials.', 401);
  }

  if (!employee.isVerified) {
    throw new AppError(
      'Staff account is not verified. Please complete OTP verification first.',
      403
    );
  }

  const tokens = await issueSessionTokens({
    userId: employee.id,
    role: 'STAFF',
    email: employee.email,
    deviceInfo,
  });

  return {
    ...tokens,
    user: await formatStaffProfile(employee),
  };
}

export async function loginStudent({ identifier, password, deviceInfo }) {
  const normalizedEmail = identifier.toLowerCase();
  const student = await prisma.student.findFirst({
    where: {
      OR: [{ email: normalizedEmail }, { rollNumber: identifier }],
    },
  });

  if (!student || !student.isActive) {
    throw new AppError('Invalid credentials.', 401);
  }

  const isMatch = await comparePassword(password, student.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid credentials.', 401);
  }

  const tokens = await issueSessionTokens({
    userId: student.id,
    role: 'STUDENT',
    email: student.email,
    deviceInfo,
  });

  return {
    ...tokens,
    user: await formatStudentProfile(student),
  };
}

async function resolveTargetUserByIdentifier(identifier, role) {
  const normalizedEmail = identifier.toLowerCase();
  if (role === 'STAFF') {
    return prisma.employee.findFirst({
      where: { OR: [{ email: normalizedEmail }, { staffId: identifier }] },
      select: { id: true, email: true, firstName: true, isActive: true },
    });
  }

  if (role === 'STUDENT') {
    return prisma.student.findFirst({
      where: { OR: [{ email: normalizedEmail }, { rollNumber: identifier }] },
      select: { id: true, email: true, firstName: true, isActive: true },
    });
  }

  return null;
}

export async function forgotPassword({ identifier, role }) {
  const user = await resolveTargetUserByIdentifier(identifier, role);

  if (user && user.isActive) {
    try {
      await createAndSendOtp({
        email: user.email,
        userRole: role,
        subject: 'Smart-Payroll Password Reset OTP',
        introText: `Hello ${user.firstName}, use the OTP below to reset your Smart-Payroll password.`,
      });
    } catch (err) {
      // Log internally while preserving anti-enumeration response.
      console.error('[Mailer Error - Forgot Password]', err.message);
    }
  }

  return {
    message:
      'If a matching active account exists, a 6-digit password reset OTP has been sent to the registered email.',
  };
}

export async function resetPassword({ identifier, role, otp, newPassword }) {
  const user = await resolveTargetUserByIdentifier(identifier, role);
  if (!user || !user.isActive) {
    throw new AppError('Invalid OTP or account details.', 400);
  }

  const otpRecord = await verifyOtpOrThrow({
    email: user.email,
    userRole: role,
    otp,
  });

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    role === 'STAFF'
      ? prisma.employee.update({ where: { id: user.id }, data: { passwordHash } })
      : prisma.student.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.passwordOtp.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, userRole: role, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { reset: true };
}

export async function rotateRefreshToken({ incomingRefreshToken, deviceInfo }) {
  if (!incomingRefreshToken) {
    throw new AppError('Refresh token is missing.', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingRefreshToken);
  } catch (_err) {
    throw new AppError('Invalid or expired refresh token.', 401);
  }

  const incomingHash = sha256Hash(incomingRefreshToken);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash: incomingHash },
  });

  if (!storedToken) {
    throw new AppError('Refresh token not recognized.', 401);
  }

  if (storedToken.revokedAt) {
    // Token reuse detected: revoke all active sessions for this user.
    await prisma.refreshToken.updateMany({
      where: {
        userId: storedToken.userId,
        userRole: storedToken.userRole,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    throw new AppError('Refresh token was already revoked. Please sign in again.', 401);
  }

  if (storedToken.expiresAt < new Date()) {
    throw new AppError('Refresh token has expired. Please sign in again.', 401);
  }

  const userProfile = await fetchFormattedProfile(decoded.sub, decoded.role);
  if (!userProfile) {
    throw new AppError('User account is inactive or no longer exists.', 401);
  }

  const newAccessToken = signAccessToken({
    sub: userProfile.id,
    role: userProfile.role,
    email: userProfile.email,
  });
  const newRefreshToken = signRefreshToken({
    sub: userProfile.id,
    role: userProfile.role,
    email: userProfile.email,
  });
  const newExpiresAt = getTokenExpiryDate(newRefreshToken);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        tokenHash: sha256Hash(newRefreshToken),
        userId: userProfile.id,
        userRole: userProfile.role,
        deviceInfo: deviceInfo || storedToken.deviceInfo,
        expiresAt: newExpiresAt,
      },
    }),
  ]);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    expiresAt: newExpiresAt,
    user: userProfile,
  };
}

export async function logoutSession({ incomingRefreshToken }) {
  if (!incomingRefreshToken) {
    return { loggedOut: true };
  }

  const tokenHash = sha256Hash(incomingRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  return { loggedOut: true };
}

export async function getAuthenticatedProfile({ userId, role }) {
  const profile = await fetchFormattedProfile(userId, role);
  if (!profile) {
    throw new AppError('User profile not found.', 404);
  }
  return profile;
}

export async function changeAuthenticatedPassword({
  userId,
  role,
  currentPassword,
  newPassword,
  currentRefreshToken,
}) {
  let account = null;

  if (role === 'ADMIN') {
    account = await prisma.admin.findUnique({ where: { id: userId } });
  } else if (role === 'STAFF') {
    account = await prisma.employee.findUnique({ where: { id: userId } });
  } else if (role === 'STUDENT') {
    account = await prisma.student.findUnique({ where: { id: userId } });
  }

  if (!account || !account.isActive) {
    throw new AppError('Account not found or inactive.', 404);
  }

  const matches = await comparePassword(currentPassword, account.passwordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const nextHash = await hashPassword(newPassword);
  const currentTokenHash = currentRefreshToken ? sha256Hash(currentRefreshToken) : null;

  const updateModelOp =
    role === 'ADMIN'
      ? prisma.admin.update({ where: { id: userId }, data: { passwordHash: nextHash } })
      : role === 'STAFF'
        ? prisma.employee.update({ where: { id: userId }, data: { passwordHash: nextHash } })
        : prisma.student.update({ where: { id: userId }, data: { passwordHash: nextHash } });

  const revokeOthersOp = prisma.refreshToken.updateMany({
    where: {
      userId,
      userRole: role,
      revokedAt: null,
      ...(currentTokenHash ? { tokenHash: { not: currentTokenHash } } : {}),
    },
    data: { revokedAt: new Date() },
  });

  await prisma.$transaction([updateModelOp, revokeOthersOp]);

  return { passwordChanged: true };
}

export async function registerDeviceToken({ userId, role, fcmToken, platform }) {
  const deviceToken = await prisma.deviceToken.upsert({
    where: { fcmToken },
    update: {
      userId,
      userRole: role,
      platform,
    },
    create: {
      userId,
      userRole: role,
      fcmToken,
      platform,
    },
    select: {
      id: true,
      fcmToken: true,
      platform: true,
      updatedAt: true,
    },
  });

  return deviceToken;
}

export async function removeDeviceToken({ userId, role, fcmToken }) {
  const deleted = await prisma.deviceToken.deleteMany({
    where: {
      fcmToken,
      userId,
      userRole: role,
    },
  });

  return { removed: deleted.count > 0 };
}
