import { Router } from 'express';
import { uploadQrMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createFeeRecordsController,
  deleteFeeRecordController,
  getPaymentConfigController,
  listAdminFeePaymentsController,
  listAdminFeeRecordsController,
  recordOfflineFeePaymentController,
  updateFeeRecordController,
  uploadPaymentQrController,
  upsertPaymentConfigController,
  verifyAdminFeePaymentController,
} from './payment.controller.js';
import {
  createFeeRecordSchema,
  listAdminFeePaymentsQuerySchema,
  listAdminFeeRecordsQuerySchema,
  offlinePaymentSchema,
  updateFeeRecordSchema,
  upsertPaymentConfigSchema,
  verifyFeePaymentSchema,
} from './payment.schema.js';

// /api/v1/admin/payment-config
export const adminPaymentConfigRouter = Router();
adminPaymentConfigRouter.get('/', getPaymentConfigController);
adminPaymentConfigRouter.put(
  '/',
  validate(upsertPaymentConfigSchema),
  upsertPaymentConfigController
);
adminPaymentConfigRouter.post('/qr', uploadQrMemory.single('qr'), uploadPaymentQrController);

// /api/v1/admin/fees
export const adminFeesRouter = Router();
adminFeesRouter.get(
  '/records',
  validate(listAdminFeeRecordsQuerySchema, 'query'),
  listAdminFeeRecordsController
);
adminFeesRouter.post(
  '/records',
  validate(createFeeRecordSchema),
  createFeeRecordsController
);
adminFeesRouter.put(
  '/records/:id',
  validate(idParamSchema, 'params'),
  validate(updateFeeRecordSchema),
  updateFeeRecordController
);
adminFeesRouter.delete(
  '/records/:id',
  validate(idParamSchema, 'params'),
  deleteFeeRecordController
);
adminFeesRouter.post(
  '/records/:id/offline-payment',
  validate(idParamSchema, 'params'),
  validate(offlinePaymentSchema),
  recordOfflineFeePaymentController
);
adminFeesRouter.get(
  '/payments',
  validate(listAdminFeePaymentsQuerySchema, 'query'),
  listAdminFeePaymentsController
);
adminFeesRouter.patch(
  '/payments/:id/verify',
  validate(idParamSchema, 'params'),
  validate(verifyFeePaymentSchema),
  verifyAdminFeePaymentController
);
