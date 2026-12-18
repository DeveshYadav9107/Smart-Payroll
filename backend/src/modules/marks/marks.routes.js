import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  bulkUpsertStaffMarksController,
  createStaffSubjectController,
  createTeacherAssignmentController,
  deleteTeacherAssignmentController,
  getAdminClassRosterController,
  getStaffMarksEntriesController,
  getStudentMarksController,
  listMyAssignmentsController,
  listStaffClassesController,
  listStaffStudentsController,
  listStaffSubjectsController,
  listTeacherAssignmentsController,
  updateStaffSubjectController,
} from './marks.controller.js';
import {
  adminClassRosterQuerySchema,
  bulkStaffMarksEntrySchema,
  createStaffSubjectExamSchema,
  createTeacherAssignmentSchema,
  listTeacherAssignmentsQuerySchema,
  staffMarksEntriesQuerySchema,
  staffMarksStudentsQuerySchema,
  staffMarksSubjectsQuerySchema,
  updateStaffSubjectExamSchema,
} from './marks.schema.js';

export const adminTeacherSubjectsRouter = Router();

adminTeacherSubjectsRouter.get(
  '/',
  validate(listTeacherAssignmentsQuerySchema, 'query'),
  listTeacherAssignmentsController
);
adminTeacherSubjectsRouter.get(
  '/class-roster',
  validate(adminClassRosterQuerySchema, 'query'),
  getAdminClassRosterController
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
staffMarksRouter.put(
  '/subjects/:id',
  validate(idParamSchema, 'params'),
  validate(updateStaffSubjectExamSchema),
  updateStaffSubjectController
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
