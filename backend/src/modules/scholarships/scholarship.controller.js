import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  applyStudentScholarship,
  awardScholarshipDirect,
  createAdminScheme,
  deleteAdminScheme,
  getStudentScholarshipsOverview,
  listAdminAwards,
  listAdminSchemes,
  requestStudentScholarshipCancellation,
  reviewAdminScholarshipCancellation,
  reviewStudentScholarship,
  updateAdminScheme,
  verifyAdminScholarshipFee,
} from './scholarship.service.js';

// Admin Controllers
export const listAdminSchemesController = asyncHandler(async (_req, res) => {
  const schemes = await listAdminSchemes();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Scholarship schemes fetched.',
    data: { schemes },
  });
});

export const createAdminSchemeController = asyncHandler(async (req, res) => {
  const scheme = await createAdminScheme(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Scholarship scheme created.',
    data: { scheme },
  });
});

export const updateAdminSchemeController = asyncHandler(async (req, res) => {
  const scheme = await updateAdminScheme(req.validated.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Scholarship scheme updated.',
    data: { scheme },
  });
});

export const deleteAdminSchemeController = asyncHandler(async (req, res) => {
  const data = await deleteAdminScheme(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Scholarship scheme deleted.',
    data,
  });
});

export const listAdminAwardsController = asyncHandler(async (req, res) => {
  const awards = await listAdminAwards(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Scholarship awards fetched.',
    data: { awards },
  });
});

export const awardScholarshipDirectController = asyncHandler(async (req, res) => {
  const data = await awardScholarshipDirect(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Scholarship awarded and ${data.recalculatedFeesCount} fee record(s) updated.`,
    data,
  });
});

export const reviewScholarshipAwardController = asyncHandler(async (req, res) => {
  const data = await reviewStudentScholarship(req.validated.params.id, req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Scholarship status updated and ${data.recalculatedFeesCount} fee record(s) recalculated.`,
    data,
  });
});

export const verifyAdminScholarshipFeeController = asyncHandler(async (req, res) => {
  const award = await verifyAdminScholarshipFee(
    req.validated.params.id,
    req.user.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Application fee status marked ${req.body.status}.`,
    data: { award },
  });
});

export const reviewAdminScholarshipCancellationController = asyncHandler(async (req, res) => {
  const data = await reviewAdminScholarshipCancellation(
    req.validated.params.id,
    req.user.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message:
      req.body.action === 'APPROVE'
        ? 'Scholarship application cancellation approved.'
        : 'Cancellation request rejected.',
    data,
  });
});

// Student Controllers
export const getStudentScholarshipsController = asyncHandler(async (req, res) => {
  const data = await getStudentScholarshipsOverview(req.user.id);
  return sendSuccess(res, { statusCode: 200, message: 'Scholarships loaded.', data });
});

export const applyStudentScholarshipController = asyncHandler(async (req, res) => {
  const application = await applyStudentScholarship(req.user.id, {
    ...req.body,
    file: req.file,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Scholarship application submitted.',
    data: { application },
  });
});

export const requestStudentScholarshipCancellationController = asyncHandler(async (req, res) => {
  const application = await requestStudentScholarshipCancellation(
    req.user.id,
    req.validated.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cancellation request sent to school administration.',
    data: { application },
  });
});
