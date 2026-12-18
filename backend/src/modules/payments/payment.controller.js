import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createFeeRecords,
  deleteFeeRecord,
  getPaymentConfigAdmin,
  listAdminFeePayments,
  listAdminFeeRecords,
  recordOfflineFeePayment,
  updateFeeRecord,
  uploadPaymentQrImage,
  upsertPaymentConfig,
  verifyAdminFeePayment,
} from './payment.service.js';

export const getPaymentConfigController = asyncHandler(async (_req, res) => {
  const config = await getPaymentConfigAdmin();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment gateway config fetched.',
    data: { config },
  });
});

export const upsertPaymentConfigController = asyncHandler(async (req, res) => {
  const config = await upsertPaymentConfig(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment gateway configuration saved.',
    data: { config },
  });
});

export const uploadPaymentQrController = asyncHandler(async (req, res) => {
  const config = await uploadPaymentQrImage(req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment QR image uploaded successfully.',
    data: { config },
  });
});

export const listAdminFeeRecordsController = asyncHandler(async (req, res) => {
  const records = await listAdminFeeRecords(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee records fetched.',
    data: { records },
  });
});

export const createFeeRecordsController = asyncHandler(async (req, res) => {
  const data = await createFeeRecords(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Assigned fee record to ${data.createdCount} student(s).`,
    data,
  });
});

export const updateFeeRecordController = asyncHandler(async (req, res) => {
  const record = await updateFeeRecord(req.validated.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee record updated.',
    data: { record },
  });
});

export const deleteFeeRecordController = asyncHandler(async (req, res) => {
  const data = await deleteFeeRecord(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee record deleted.',
    data,
  });
});

export const listAdminFeePaymentsController = asyncHandler(async (req, res) => {
  const payments = await listAdminFeePayments(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee payments fetched.',
    data: { payments },
  });
});

export const verifyAdminFeePaymentController = asyncHandler(async (req, res) => {
  const data = await verifyAdminFeePayment(
    req.validated.params.id,
    req.user.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Payment ${req.body.status.toLowerCase()}.`,
    data,
  });
});

export const recordOfflineFeePaymentController = asyncHandler(async (req, res) => {
  const data = await recordOfflineFeePayment(
    req.validated.params.id,
    req.user.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Offline fee payment recorded and marked approved.',
    data,
  });
});
