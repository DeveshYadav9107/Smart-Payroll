import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  getSchoolProfile,
  uploadSchoolLogo,
  upsertSchoolProfile,
} from './school.service.js';

export const getSchoolProfileController = asyncHandler(async (_req, res) => {
  const profile = await getSchoolProfile();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School profile fetched.',
    data: { profile },
  });
});

export const upsertSchoolProfileController = asyncHandler(async (req, res) => {
  const profile = await upsertSchoolProfile(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School profile saved successfully.',
    data: { profile },
  });
});

export const uploadSchoolLogoController = asyncHandler(async (req, res) => {
  const profile = await uploadSchoolLogo(req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School logo uploaded successfully.',
    data: { profile },
  });
});
