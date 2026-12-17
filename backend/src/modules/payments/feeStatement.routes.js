import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  deleteFeeStatementAdminController,
  downloadFeeStatementAdminController,
  downloadLiveStudentFeeStatementController,
  downloadStudentFeeStatementController,
  generateFeeStatementAdminController,
  listAdminFeeStatementsController,
  listStudentFeeStatementsController,
} from './feeStatement.controller.js';
import {
  generateFeeStatementSchema,
  listAdminFeeStatementsQuerySchema,
} from './feeStatement.schema.js';

export const adminFeeStatementsRouter = Router();

adminFeeStatementsRouter.get(
  '/',
  validate(listAdminFeeStatementsQuerySchema, 'query'),
  listAdminFeeStatementsController
);
adminFeeStatementsRouter.post(
  '/generate',
  validate(generateFeeStatementSchema),
  generateFeeStatementAdminController
);
adminFeeStatementsRouter.get(
  '/:id/download',
  validate(idParamSchema, 'params'),
  downloadFeeStatementAdminController
);
adminFeeStatementsRouter.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteFeeStatementAdminController
);

export const studentFeeStatementsRouter = Router();

studentFeeStatementsRouter.get('/', listStudentFeeStatementsController);
studentFeeStatementsRouter.get('/live/download', downloadLiveStudentFeeStatementController);
studentFeeStatementsRouter.get(
  '/:id/download',
  validate(idParamSchema, 'params'),
  downloadStudentFeeStatementController
);
