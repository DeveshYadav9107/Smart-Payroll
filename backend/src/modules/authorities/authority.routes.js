import { Router } from 'express';
import { uploadPhotoMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createAuthorityAdminController,
  deleteAuthorityAdminController,
  listAdminAuthoritiesController,
  updateAuthorityAdminController,
  uploadAuthorityPhotoAdminController,
} from './authority.controller.js';
import { createAuthoritySchema, updateAuthoritySchema } from './authority.schema.js';

export const adminAuthoritiesRouter = Router();

adminAuthoritiesRouter.get('/', listAdminAuthoritiesController);
adminAuthoritiesRouter.post('/', validate(createAuthoritySchema), createAuthorityAdminController);
adminAuthoritiesRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateAuthoritySchema),
  updateAuthorityAdminController
);
adminAuthoritiesRouter.post(
  '/:id/photo',
  validate(idParamSchema, 'params'),
  uploadPhotoMemory.single('photo'),
  uploadAuthorityPhotoAdminController
);
adminAuthoritiesRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteAuthorityAdminController
);
