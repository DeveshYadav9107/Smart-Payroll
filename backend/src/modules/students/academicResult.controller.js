import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createAcademicResultAdmin,
  deleteAcademicResultAdmin,
  getStudentMultiYearResults,
  listAcademicResultsAdmin,
  updateAcademicResultAdmin,
} from './academicResult.service.js';

export const listAcademicResultsAdminController = asyncHandler(async (req, res) => {
  const results = await listAcademicResultsAdmin(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Academic results fetched.',
    data: { results },
  });
});

export const createAcademicResultAdminController = asyncHandler(async (req, res) => {
  const result = await createAcademicResultAdmin(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Academic result saved.',
    data: { result },
  });
});

export const updateAcademicResultAdminController = asyncHandler(async (req, res) => {
  const result = await updateAcademicResultAdmin(req.validated.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Academic result updated.',
    data: { result },
  });
});

export const deleteAcademicResultAdminController = asyncHandler(async (req, res) => {
  const data = await deleteAcademicResultAdmin(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Academic result deleted.',
    data,
  });
});

export const getStudentResultsController = asyncHandler(async (req, res) => {
  const data = await getStudentMultiYearResults(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student multi-year results fetched.',
    data,
  });
});
