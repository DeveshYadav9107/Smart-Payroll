import { Router } from 'express';
import { uploadMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  applyStudentScholarshipController,
  awardScholarshipDirectController,
  createAdminSchemeController,
  deleteAdminSchemeController,
  getStudentScholarshipsController,
  listAdminAwardsController,
  listAdminSchemesController,
  requestStudentScholarshipCancellationController,
  reviewAdminScholarshipCancellationController,
  reviewScholarshipAwardController,
  updateAdminSchemeController,
  verifyAdminScholarshipFeeController,
} from './scholarship.controller.js';
import {
  adminReviewCancellationSchema,
  adminVerifyScholarshipFeeSchema,
  createScholarshipSchemeSchema,
  directAwardScholarshipSchema,
  listAwardsQuerySchema,
  reviewScholarshipAwardSchema,
  studentApplyScholarshipSchema,
  studentRequestCancellationSchema,
  updateScholarshipSchemeSchema,
} from './scholarship.schema.js';

export const adminScholarshipRouter = Router();

adminScholarshipRouter.get('/schemes', listAdminSchemesController);
adminScholarshipRouter.post(
  '/schemes',
  validate(createScholarshipSchemeSchema),
  createAdminSchemeController
);
adminScholarshipRouter.put(
  '/schemes/:id',
  validate(idParamSchema, 'params'),
  validate(updateScholarshipSchemeSchema),
  updateAdminSchemeController
);
adminScholarshipRouter.delete(
  '/schemes/:id',
  validate(idParamSchema, 'params'),
  deleteAdminSchemeController
);

adminScholarshipRouter.get(
  '/awards',
  validate(listAwardsQuerySchema, 'query'),
  listAdminAwardsController
);
adminScholarshipRouter.post(
  '/awards',
  validate(directAwardScholarshipSchema),
  awardScholarshipDirectController
);
adminScholarshipRouter.patch(
  '/awards/:id',
  validate(idParamSchema, 'params'),
  validate(reviewScholarshipAwardSchema),
  reviewScholarshipAwardController
);
adminScholarshipRouter.patch(
  '/awards/:id/verify-fee',
  validate(idParamSchema, 'params'),
  validate(adminVerifyScholarshipFeeSchema),
  verifyAdminScholarshipFeeController
);
adminScholarshipRouter.patch(
  '/awards/:id/cancellation',
  validate(idParamSchema, 'params'),
  validate(adminReviewCancellationSchema),
  reviewAdminScholarshipCancellationController
);

export const studentScholarshipRouter = Router();

studentScholarshipRouter.get('/', getStudentScholarshipsController);
studentScholarshipRouter.post(
  '/apply',
  uploadMemory.single('proof'),
  validate(studentApplyScholarshipSchema),
  applyStudentScholarshipController
);
studentScholarshipRouter.post(
  '/:id/request-cancellation',
  validate(idParamSchema, 'params'),
  validate(studentRequestCancellationSchema),
  requestStudentScholarshipCancellationController
);
