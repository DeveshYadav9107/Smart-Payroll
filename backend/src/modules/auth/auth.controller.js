import { AppError } from '../../middlewares/error.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  REFRESH_COOKIE_NAME,
  changeAuthenticatedPassword,
  clearRefreshCookie,
  forgotPassword,
  getAuthenticatedProfile,
  getRefreshCookieOptions,
  isMobileClient,
  loginAdmin,
  loginStaff,
  loginStudent,
  loginUnified,
  logoutSession,
  registerDeviceToken,
  registerStaff,
  removeDeviceToken,
  resetPassword,
  rotateRefreshToken,
  verifyStaffOtp,
} from './auth.service.js';

function getIncomingRefreshToken(req) {
  if (isMobileClient(req)) {
    return req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME] || null;
  }
  return req.cookies?.[REFRESH_COOKIE_NAME] || null;
}

function sendAuthSessionResponse(req, res, { message, session }) {
  res.cookie(
    REFRESH_COOKIE_NAME,
    session.refreshToken,
    getRefreshCookieOptions(session.expiresAt)
  );

  const responseData = {
    accessToken: session.accessToken,
    user: session.user,
    ...(isMobileClient(req) ? { refreshToken: session.refreshToken } : {}),
  };

  return sendSuccess(res, {
    statusCode: 200,
    message,
    data: responseData,
  });
}

export const unifiedLoginController = asyncHandler(async (req, res) => {
  const session = await loginUnified({
    identifier: req.body.identifier,
    password: req.body.password,
    deviceInfo: req.headers['user-agent'],
  });
  return sendAuthSessionResponse(req, res, {
    message: 'Login successful',
    session,
  });
});

export function disabledEndpointController(message) {
  return (_req, _res, next) => {
    next(new AppError(message, 403));
  };
}

export const adminLoginController = asyncHandler(async (req, res) => {
  const session = await loginAdmin({
    email: req.body.email,
    password: req.body.password,
    deviceInfo: req.headers['user-agent'],
  });
  return sendAuthSessionResponse(req, res, {
    message: 'Admin signed in successfully.',
    session,
  });
});

export const staffRegisterController = asyncHandler(async (req, res) => {
  const result = await registerStaff(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Staff registered. Please verify the 6-digit OTP sent to your email.',
    data: result,
  });
});

export const staffVerifyOtpController = asyncHandler(async (req, res) => {
  const result = await verifyStaffOtp(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff account verified successfully.',
    data: result,
  });
});

export const staffLoginController = asyncHandler(async (req, res) => {
  const session = await loginStaff({
    identifier: req.body.identifier,
    password: req.body.password,
    deviceInfo: req.headers['user-agent'],
  });
  return sendAuthSessionResponse(req, res, {
    message: 'Staff signed in successfully.',
    session,
  });
});

export const studentLoginController = asyncHandler(async (req, res) => {
  const session = await loginStudent({
    identifier: req.body.identifier,
    password: req.body.password,
    deviceInfo: req.headers['user-agent'],
  });
  return sendAuthSessionResponse(req, res, {
    message: 'Student signed in successfully.',
    session,
  });
});

export const forgotPasswordController = asyncHandler(async (req, res) => {
  const result = await forgotPassword(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.message,
    data: null,
  });
});

export const resetPasswordController = asyncHandler(async (req, res) => {
  const result = await resetPassword(req.body);
  clearRefreshCookie(res);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password reset successfully. Please sign in with your new password.',
    data: result,
  });
});

export const refreshController = asyncHandler(async (req, res) => {
  const incomingRefreshToken = getIncomingRefreshToken(req);
  try {
    const session = await rotateRefreshToken({
      incomingRefreshToken,
      deviceInfo: req.headers['user-agent'],
    });
    return sendAuthSessionResponse(req, res, {
      message: 'Session refreshed successfully.',
      session,
    });
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
});

export const logoutController = asyncHandler(async (req, res) => {
  const incomingRefreshToken = getIncomingRefreshToken(req);
  const result = await logoutSession({ incomingRefreshToken });
  clearRefreshCookie(res);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully.',
    data: result,
  });
});

export const meController = asyncHandler(async (req, res) => {
  const profile = await getAuthenticatedProfile({
    userId: req.user.id,
    role: req.user.role,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated profile fetched.',
    data: { user: profile },
  });
});

export const changePasswordController = asyncHandler(async (req, res) => {
  const currentRefreshToken = getIncomingRefreshToken(req);
  const result = await changeAuthenticatedPassword({
    userId: req.user.id,
    role: req.user.role,
    currentPassword: req.body.oldPassword,
    newPassword: req.body.newPassword,
    currentRefreshToken,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password changed successfully. Other active sessions were signed out.',
    data: result,
  });
});

export const registerDeviceTokenController = asyncHandler(async (req, res) => {
  const deviceToken = await registerDeviceToken({
    userId: req.user.id,
    role: req.user.role,
    fcmToken: req.body.fcmToken,
    platform: req.body.platform,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Device token registered.',
    data: { deviceToken },
  });
});

export const deleteDeviceTokenController = asyncHandler(async (req, res) => {
  const result = await removeDeviceToken({
    userId: req.user.id,
    role: req.user.role,
    fcmToken: req.body.fcmToken,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Device token removed.',
    data: result,
  });
});
