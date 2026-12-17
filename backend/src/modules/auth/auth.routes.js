import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authStrictLimiter } from '../../middlewares/rateLimit.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  disabledEndpointController,
  logoutController,
  meController,
  refreshController,
  unifiedLoginController,
} from './auth.controller.js';
import { refreshBodySchema, unifiedLoginSchema } from './auth.schema.js';

const router = Router();

// Single unified login entrypoint across Admin, Staff, and Student portals
router.post(
  '/login',
  authStrictLimiter,
  validate(unifiedLoginSchema),
  unifiedLoginController
);

// Public self-registration & self OTP flows are disabled; credentials are issued by Administration
router.post(
  '/staff/register',
  authStrictLimiter,
  disabledEndpointController(
    'Self-registration is disabled. Accounts are issued by School Administration.'
  )
);

router.post(
  '/staff/verify-otp',
  authStrictLimiter,
  disabledEndpointController(
    'Self-registration is disabled. Accounts are issued by School Administration.'
  )
);

router.post('/refresh', validate(refreshBodySchema), refreshController);
router.post('/logout', validate(refreshBodySchema), logoutController);

router.get('/me', authenticate, meController);

// Self-service password changes are managed by Administration for now
router.post(
  '/change-password',
  authenticate,
  disabledEndpointController('Password changes are managed by Administration for now.')
);

export default router;
