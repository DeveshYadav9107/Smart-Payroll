import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { getAdminDashboardMetrics } from './dashboard.service.js';

export const getAdminDashboardController = asyncHandler(async (_req, res) => {
  const dashboard = await getAdminDashboardMetrics();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin dashboard metrics fetched.',
    data: dashboard,
  });
});
