import { Router } from 'express';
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
  reviewScholarshipAwardController,
  updateAdminSchemeController,
} from './scholarship.controller.js';
import {
  createScholarshipSchemeSchema,
  directAwardScholarshipSchema,
  listAwardsQuerySchema,
  reviewScholarshipAwardSchema,
  studentApplyScholarshipSchema,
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

export const studentScholarshipRouter = Router();

studentScholarshipRouter.get('/', getStudentScholarshipsController);
studentScholarshipRouter.post(
  '/apply',
  validate(studentApplyScholarshipSchema),
  applyStudentScholarshipController
);
