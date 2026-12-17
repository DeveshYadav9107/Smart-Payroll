import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  buildFeeStatementPdfAdmin,
  buildStudentFeeStatementPdf,
  deleteFeeStatementAdmin,
  generateFeeStatementAdmin,
  listAdminFeeStatements,
  listStudentFeeStatements,
} from './feeStatement.service.js';

function sendPdfDownload(res, { filename, buffer }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
}

export const listAdminFeeStatementsController = asyncHandler(async (req, res) => {
  const statements = await listAdminFeeStatements(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee statements fetched.',
    data: { statements },
  });
});

export const generateFeeStatementAdminController = asyncHandler(async (req, res) => {
  const statement = await generateFeeStatementAdmin(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Official fee statement generated.',
    data: { statement },
  });
});

export const deleteFeeStatementAdminController = asyncHandler(async (req, res) => {
  const data = await deleteFeeStatementAdmin(req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee statement deleted.',
    data,
  });
});

export const downloadFeeStatementAdminController = asyncHandler(async (req, res) => {
  const pdf = await buildFeeStatementPdfAdmin(req.validated.params.id);
  return sendPdfDownload(res, pdf);
});

export const listStudentFeeStatementsController = asyncHandler(async (req, res) => {
  const data = await listStudentFeeStatements(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student fee statements fetched.',
    data,
  });
});

export const downloadLiveStudentFeeStatementController = asyncHandler(async (req, res) => {
  const pdf = await buildStudentFeeStatementPdf(req.user.id, 'live');
  return sendPdfDownload(res, pdf);
});

export const downloadStudentFeeStatementController = asyncHandler(async (req, res) => {
  const pdf = await buildStudentFeeStatementPdf(req.user.id, req.validated.params.id);
  return sendPdfDownload(res, pdf);
});
