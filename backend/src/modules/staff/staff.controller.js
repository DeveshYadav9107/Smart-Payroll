import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  applyStaffLeave,
  cancelStaffLeave,
  createStaffCorrection,
  createStaffSupportTicket,
  deleteStaffDocument,
  getStaffDashboard,
  getStaffDocumentDownloadUrl,
  getStaffPayslipReceipt,
  getStaffProfile,
  getTodayStaffAttendance,
  listStaffAttendanceHistory,
  listStaffCorrections,
  listStaffDocuments,
  listStaffLeaves,
  listStaffPayslips,
  listStaffSupportTickets,
  punchInStaff,
  punchOutStaff,
  updateStaffProfile,
  uploadOwnStaffPhoto,
  uploadStaffDocument,
} from './staff.service.js';
import {
  getSupportTicketMessages,
  postSupportTicketMessage,
} from '../../utils/supportChat.js';

export const staffDashboardController = asyncHandler(async (req, res) => {
  const data = await getStaffDashboard(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff dashboard fetched.',
    data,
  });
});

export const getStaffProfileController = asyncHandler(async (req, res) => {
  const profile = await getStaffProfile(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Staff profile fetched.',
    data: { profile },
  });
});

export const updateStaffProfileController = asyncHandler(async (req, res) => {
  const profile = await updateStaffProfile(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Personal information updated.',
    data: { profile },
  });
});

export const uploadOwnStaffPhotoController = asyncHandler(async (req, res) => {
  const profile = await uploadOwnStaffPhoto(req.user.id, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile photo updated successfully.',
    data: { profile },
  });
});

export const getTodayAttendanceController = asyncHandler(async (req, res) => {
  const attendance = await getTodayStaffAttendance(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Today attendance fetched.',
    data: { attendance },
  });
});

export const punchInController = asyncHandler(async (req, res) => {
  const attendance = await punchInStaff(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Punched in successfully.',
    data: { attendance },
  });
});

export const punchOutController = asyncHandler(async (req, res) => {
  const attendance = await punchOutStaff(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Punched out successfully.',
    data: { attendance },
  });
});

export const attendanceHistoryController = asyncHandler(async (req, res) => {
  const records = await listStaffAttendanceHistory(req.user.id, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance history fetched.',
    data: { records },
  });
});

export const listCorrectionsController = asyncHandler(async (req, res) => {
  const corrections = await listStaffCorrections(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Correction requests fetched.',
    data: { corrections },
  });
});

export const createCorrectionController = asyncHandler(async (req, res) => {
  const correction = await createStaffCorrection(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Attendance correction request submitted.',
    data: { correction },
  });
});

export const listStaffLeavesController = asyncHandler(async (req, res) => {
  const data = await listStaffLeaves(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave requests fetched.',
    data,
  });
});

export const applyStaffLeaveController = asyncHandler(async (req, res) => {
  const leave = await applyStaffLeave(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Leave application submitted.',
    data: { leave },
  });
});

export const cancelStaffLeaveController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const result = await cancelStaffLeave(req.user.id, id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave request cancelled.',
    data: result,
  });
});

export const listStaffPayslipsController = asyncHandler(async (req, res) => {
  const payslips = await listStaffPayslips(req.user.id, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payslips fetched.',
    data: { payslips },
  });
});

export const getStaffPayslipReceiptController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const receipt = await getStaffPayslipReceipt(req.user.id, id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payslip receipt fetched.',
    data: receipt,
  });
});

export const listStaffDocumentsController = asyncHandler(async (req, res) => {
  const documents = await listStaffDocuments(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Documents fetched.',
    data: { documents },
  });
});

export const uploadStaffDocumentController = asyncHandler(async (req, res) => {
  const document = await uploadStaffDocument(req.user.id, {
    ...req.body,
    file: req.file,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Document uploaded successfully.',
    data: { document },
  });
});

export const getStaffDocumentDownloadUrlController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const data = await getStaffDocumentDownloadUrl(req.user.id, id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pre-signed download URL generated.',
    data,
  });
});

export const deleteStaffDocumentController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const data = await deleteStaffDocument(req.user.id, id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Document deleted successfully.',
    data,
  });
});

export const listStaffSupportTicketsController = asyncHandler(async (req, res) => {
  const tickets = await listStaffSupportTickets(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Support tickets fetched.',
    data: { tickets },
  });
});

export const createStaffSupportTicketController = asyncHandler(async (req, res) => {
  const ticket = await createStaffSupportTicket(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Support ticket created.',
    data: { ticket },
  });
});

export const getStaffTicketMessagesController = asyncHandler(async (req, res) => {
  const data = await getSupportTicketMessages({
    ticketId: req.validated.params.id,
    requesterId: req.user.id,
    requesterRole: 'STAFF',
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ticket conversation fetched.',
    data,
  });
});

export const postStaffTicketMessageController = asyncHandler(async (req, res) => {
  const data = await postSupportTicketMessage({
    ticketId: req.validated.params.id,
    senderId: req.user.id,
    senderRole: 'STAFF',
    message: req.body.message,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Message sent.',
    data,
  });
});
