import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  bulkUpsertStaffMarksController,
  createStaffSubjectController,
  getStaffMarksEntriesController,
  getStudentMarksController,
  listStaffClassesController,
  listStaffStudentsController,
  listStaffSubjectsController,
} from './marks.controller.js';
import {
  bulkStaffMarksEntrySchema,
  createStaffSubjectExamSchema,
  staffMarksEntriesQuerySchema,
  staffMarksStudentsQuerySchema,
  staffMarksSubjectsQuerySchema,
} from './marks.schema.js';

export const staffMarksRouter = Router();

staffMarksRouter.get('/classes', listStaffClassesController);
staffMarksRouter.get(
  '/students',
  validate(staffMarksStudentsQuerySchema, 'query'),
  listStaffStudentsController
);
staffMarksRouter.get(
  '/subjects',
  validate(staffMarksSubjectsQuerySchema, 'query'),
  listStaffSubjectsController
);
staffMarksRouter.post(
  '/subjects',
  validate(createStaffSubjectExamSchema),
  createStaffSubjectController
);
staffMarksRouter.get(
  '/entries',
  validate(staffMarksEntriesQuerySchema, 'query'),
  getStaffMarksEntriesController
);
staffMarksRouter.post(
  '/entries/bulk',
  validate(bulkStaffMarksEntrySchema),
  bulkUpsertStaffMarksController
);

export const studentMarksRouter = Router();

studentMarksRouter.get('/', getStudentMarksController);
