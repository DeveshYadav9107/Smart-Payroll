import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  listStaffCredentials,
  resetStaffPassword,
  updateStaffId,
  verifyStaffAccount,
} from './staffCredentials.service.js';

export const listStaffCredentialsController = asyncHandler(async (req, res) => {
  const staff = await listStaffCredentials(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff credentials fetched.',
    data: { staff },
  });
});

export const resetStaffPasswordController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const result = await resetStaffPassword(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff password updated successfully.',
    data: result,
  });
});

export const updateStaffIdController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const employee = await updateStaffId(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff ID updated successfully.',
    data: { employee },
  });
});

export const verifyStaffAccountController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const employee = await verifyStaffAccount(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff account verified successfully.',
    data: { employee },
  });
});
