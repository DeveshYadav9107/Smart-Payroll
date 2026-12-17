import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authStrictLimiter } from '../../middlewares/rateLimit.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  adminLoginController,
  changePasswordController,
  forgotPasswordController,
  logoutController,
  meController,
  refreshController,
  resetPasswordController,
  staffLoginController,
  staffRegisterController,
  staffVerifyOtpController,
  studentLoginController,
} from './auth.controller.js';
import {
  adminLoginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  identifierLoginSchema,
  refreshBodySchema,
  resetPasswordSchema,
  staffRegisterSchema,
  verifyStaffOtpSchema,
} from './auth.schema.js';

const router = Router();

router.post(
  '/admin/login',
  authStrictLimiter,
  validate(adminLoginSchema),
  adminLoginController
);

router.post(
  '/staff/register',
  authStrictLimiter,
  validate(staffRegisterSchema),
  staffRegisterController
);

router.post(
  '/staff/verify-otp',
  authStrictLimiter,
  validate(verifyStaffOtpSchema),
  staffVerifyOtpController
);

router.post(
  '/staff/login',
  authStrictLimiter,
  validate(identifierLoginSchema),
  staffLoginController
);

router.post(
  '/student/login',
  authStrictLimiter,
  validate(identifierLoginSchema),
  studentLoginController
);

router.post(
  '/forgot-password',
  authStrictLimiter,
  validate(forgotPasswordSchema),
  forgotPasswordController
);

router.post(
  '/reset-password',
  authStrictLimiter,
  validate(resetPasswordSchema),
  resetPasswordController
);

router.post('/refresh', validate(refreshBodySchema), refreshController);
router.post('/logout', validate(refreshBodySchema), logoutController);

router.get('/me', authenticate, meController);
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  changePasswordController
);

export default router;
