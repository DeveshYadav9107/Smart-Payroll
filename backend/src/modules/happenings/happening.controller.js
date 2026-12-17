import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createHappening,
  deleteHappening,
  listAdminHappenings,
  listPublishedHappenings,
  updateHappening,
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
