import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createAcademicResultAdminController,
  deleteAcademicResultAdminController,
  listAcademicResultsAdminController,
  updateAcademicResultAdminController,
} from './academicResult.controller.js';
import {
  createAcademicResultSchema,
  listAcademicResultsQuerySchema,
  updateAcademicResultSchema,
} from './academicResult.schema.js';

export const adminAcademicResultsRouter = Router();

adminAcademicResultsRouter.get(
  '/',
  validate(listAcademicResultsQuerySchema, 'query'),
  listAcademicResultsAdminController
);
adminAcademicResultsRouter.post(
  '/',
  validate(createAcademicResultSchema),
  createAcademicResultAdminController
);
adminAcademicResultsRouter.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateAcademicResultSchema),
  updateAcademicResultAdminController
);
adminAcademicResultsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteAcademicResultAdminController
);
