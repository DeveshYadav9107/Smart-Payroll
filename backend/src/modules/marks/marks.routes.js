import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  bulkUpsertStaffMarksController,
  createStaffSubjectController,
  createTeacherAssignmentController,
  deleteTeacherAssignmentController,
  getStaffMarksEntriesController,
  getStudentMarksController,
  listMyAssignmentsController,
  listStaffClassesController,
  listStaffStudentsController,
  listStaffSubjectsController,
  listTeacherAssignmentsController,
} from './marks.controller.js';
import {
  bulkStaffMarksEntrySchema,
  createStaffSubjectExamSchema,
  createTeacherAssignmentSchema,
  listTeacherAssignmentsQuerySchema,
  staffMarksEntriesQuerySchema,
  staffMarksStudentsQuerySchema,
  staffMarksSubjectsQuerySchema,
} from './marks.schema.js';

export const adminTeacherSubjectsRouter = Router();

adminTeacherSubjectsRouter.get(
  '/',
  validate(listTeacherAssignmentsQuerySchema, 'query'),
  listTeacherAssignmentsController
);
adminTeacherSubjectsRouter.post(
  '/',
  validate(createTeacherAssignmentSchema),
  createTeacherAssignmentController
);
adminTeacherSubjectsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteTeacherAssignmentController
);

export const staffMarksRouter = Router();

staffMarksRouter.get('/my-assignments', listMyAssignmentsController);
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
