import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createHappening,
  createStaffHappening,
  deleteHappening,
  deleteStaffHappening,
  listAdminHappenings,
  listPublishedHappenings,
  listStaffHappenings,
  updateHappening,
  updateStaffHappening,
} from './happening.service.js';

export const listAdminHappeningsController = asyncHandler(async (_req, res) => {
  const happenings = await listAdminHappenings();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Happenings fetched.',
    data: { happenings },
  });
});

export const createHappeningController = asyncHandler(async (req, res) => {
  const happening = await createHappening(req.user.id, req.body, req.file);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Happening published.',
    data: { happening },
  });
});

export const updateHappeningController = asyncHandler(async (req, res) => {
  const happening = await updateHappening(req.validated.params.id, req.body, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Happening updated.',
    data: { happening },
  });
});

export const deleteHappeningController = asyncHandler(async (req, res) => {
  const data = await deleteHappening(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Happening deleted.',
    data,
  });
});

export const listPublicHappeningsController = asyncHandler(async (_req, res) => {
  const happenings = await listPublishedHappenings();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School happenings fetched.',
    data: { happenings },
  });
});

// Staff (Teacher) Happenings Controllers
export const listStaffHappeningsController = asyncHandler(async (req, res) => {
  const happenings = await listStaffHappenings(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Campus happenings fetched.',
    data: { happenings },
  });
});

export const createStaffHappeningController = asyncHandler(async (req, res) => {
  const happening = await createStaffHappening(req.user.id, req.body, req.file);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Happening published to school feed.',
    data: { happening },
  });
});

export const updateStaffHappeningController = asyncHandler(async (req, res) => {
  const happening = await updateStaffHappening(
    req.user.id,
    req.validated.params.id,
    req.body,
    req.file
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Happening updated.',
    data: { happening },
  });
});

export const deleteStaffHappeningController = asyncHandler(async (req, res) => {
  const data = await deleteStaffHappening(req.user.id, req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Happening deleted.',
    data,
  });
});
