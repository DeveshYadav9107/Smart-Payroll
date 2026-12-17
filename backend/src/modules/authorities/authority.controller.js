import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createAuthorityAdmin,
  deleteAuthorityAdmin,
  listAdminAuthorities,
  updateAuthorityAdmin,
  uploadAuthorityPhotoAdmin,
} from './authority.service.js';

export const listAdminAuthoritiesController = asyncHandler(async (_req, res) => {
  const authorities = await listAdminAuthorities();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School authorities fetched.',
    data: { authorities },
  });
});

export const createAuthorityAdminController = asyncHandler(async (req, res) => {
  const authority = await createAuthorityAdmin(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'School authority added.',
    data: { authority },
  });
});

export const updateAuthorityAdminController = asyncHandler(async (req, res) => {
  const authority = await updateAuthorityAdmin(req.validated.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School authority updated.',
    data: { authority },
  });
});

export const uploadAuthorityPhotoAdminController = asyncHandler(async (req, res) => {
  const authority = await uploadAuthorityPhotoAdmin(req.validated.params.id, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authority photo uploaded.',
    data: { authority },
  });
});

export const deleteAuthorityAdminController = asyncHandler(async (req, res) => {
  const data = await deleteAuthorityAdmin(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School authority deleted.',
    data,
  });
});
