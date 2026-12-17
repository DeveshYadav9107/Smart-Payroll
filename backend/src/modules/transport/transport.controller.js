import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createAdminRoute,
  createAdminStop,
  deleteAdminRoute,
  deleteAdminStop,
  getStudentTransportOverview,
  listAdminAllocations,
  listAdminRoutes,
  optInStudentTransport,
  optOutStudentTransport,
  updateAdminRoute,
  updateAdminStop,
} from './transport.service.js';

// Admin Controllers
export const listAdminRoutesController = asyncHandler(async (_req, res) => {
  const routes = await listAdminRoutes();
  return sendSuccess(res, { statusCode: 200, message: 'Transport routes fetched.', data: { routes } });
});

export const createAdminRouteController = asyncHandler(async (req, res) => {
  const route = await createAdminRoute(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Transport route created.', data: { route } });
});

export const updateAdminRouteController = asyncHandler(async (req, res) => {
  const route = await updateAdminRoute(req.validated.params.id, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Transport route updated.', data: { route } });
});

export const deleteAdminRouteController = asyncHandler(async (req, res) => {
  const data = await deleteAdminRoute(req.validated.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Transport route deleted.', data });
});

export const createAdminStopController = asyncHandler(async (req, res) => {
  const stop = await createAdminStop(req.validated.params.routeId, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Transport stop added.', data: { stop } });
});

export const updateAdminStopController = asyncHandler(async (req, res) => {
  const stop = await updateAdminStop(req.validated.params.stopId, req.body);
  return sendSuccess(res, { statusCode: 200, message: 'Transport stop updated.', data: { stop } });
});

export const deleteAdminStopController = asyncHandler(async (req, res) => {
  const data = await deleteAdminStop(req.validated.params.stopId);
  return sendSuccess(res, { statusCode: 200, message: 'Transport stop deleted.', data });
});

export const listAdminAllocationsController = asyncHandler(async (req, res) => {
  const allocations = await listAdminAllocations(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Transport allocations fetched.',
    data: { allocations },
  });
});

// Student Controllers
export const getStudentTransportController = asyncHandler(async (req, res) => {
  const data = await getStudentTransportOverview(req.user.id);
  return sendSuccess(res, { statusCode: 200, message: 'Transport details fetched.', data });
});

export const optInStudentTransportController = asyncHandler(async (req, res) => {
  const data = await optInStudentTransport(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Transport facility activated and fee added to Fee Management.',
    data,
  });
});

export const optOutStudentTransportController = asyncHandler(async (req, res) => {
  const data = await optOutStudentTransport(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: data.message,
    data: { allocation: data.allocation },
  });
});
