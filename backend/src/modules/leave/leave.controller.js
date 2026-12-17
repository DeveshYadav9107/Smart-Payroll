import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  listAdminStaffLeaves,
  reviewAdminStaffLeave,
} from './leave.service.js';

export const listAdminLeavesController = asyncHandler(async (req, res) => {
  const leaves = await listAdminStaffLeaves(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff leave requests fetched.',
    data: { leaves },
  });
});

export const reviewAdminLeaveController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const leave = await reviewAdminStaffLeave(id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Leave request ${leave.status.toLowerCase()}.`,
    data: { leave },
  });
});
