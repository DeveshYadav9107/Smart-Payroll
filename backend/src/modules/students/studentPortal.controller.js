import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  applyStudentLeave,
  cancelStudentLeave,
  createStudentSupportTicket,
  getStudentAttendance,
  getStudentDashboard,
  getStudentExams,
  getStudentFeePaymentReceipt,
  getStudentPaymentConfig,
  getStudentProfile,
  getStudentSingleFeeStatementPdf,
  getStudentTimetable,
  listStudentFeesAndPayments,
  listStudentLeaves,
  listStudentNotifications,
  listStudentSupportTickets,
  submitStudentFeePayment,
  updateStudentProfile,
  uploadOwnStudentPhoto,
} from './studentPortal.service.js';
import { getStudentAuthoritiesAndTeachers } from '../authorities/authority.service.js';
import {
  getSupportTicketMessages,
  postSupportTicketMessage,
} from '../../utils/supportChat.js';

export const studentDashboardController = asyncHandler(async (req, res) => {
  const data = await getStudentDashboard(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student dashboard fetched.',
    data,
  });
});

export const getStudentProfileController = asyncHandler(async (req, res) => {
  const profile = await getStudentProfile(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student profile fetched.',
    data: { profile },
  });
});

export const updateStudentProfileController = asyncHandler(async (req, res) => {
  const profile = await updateStudentProfile(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Contact information updated.',
    data: { profile },
  });
});

export const uploadOwnStudentPhotoController = asyncHandler(async (req, res) => {
  const profile = await uploadOwnStudentPhoto(req.user.id, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile photo updated.',
    data: { profile },
  });
});

export const getStudentAttendanceController = asyncHandler(async (req, res) => {
  const data = await getStudentAttendance(req.user.id, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student attendance fetched.',
    data,
  });
});

export const getStudentTimetableController = asyncHandler(async (req, res) => {
  const data = await getStudentTimetable(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Timetable fetched.',
    data,
  });
});

export const getStudentExamsController = asyncHandler(async (req, res) => {
  const data = await getStudentExams(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Examination data fetched.',
    data,
  });
});

export const listStudentLeavesController = asyncHandler(async (req, res) => {
  const leaves = await listStudentLeaves(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student leave applications fetched.',
    data: { leaves },
  });
});

export const applyStudentLeaveController = asyncHandler(async (req, res) => {
  const leave = await applyStudentLeave(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Leave application submitted.',
    data: { leave },
  });
});

export const cancelStudentLeaveController = asyncHandler(async (req, res) => {
  const data = await cancelStudentLeave(req.user.id, req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Leave application cancelled.',
    data,
  });
});

export const listStudentNotificationsController = asyncHandler(async (req, res) => {
  const notifications = await listStudentNotifications(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications fetched.',
    data: { notifications },
  });
});

export const listStudentFeesController = asyncHandler(async (req, res) => {
  const data = await listStudentFeesAndPayments(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee records and payment history fetched.',
    data,
  });
});

export const getStudentPaymentConfigController = asyncHandler(async (_req, res) => {
  const config = await getStudentPaymentConfig();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment gateway config fetched.',
    data: { config },
  });
});

export const submitStudentFeePaymentController = asyncHandler(async (req, res) => {
  const payment = await submitStudentFeePayment(req.user.id, {
    ...req.body,
    file: req.file,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Fee payment submitted and pending admin verification.',
    data: { payment },
  });
});

export const getStudentFeeReceiptController = asyncHandler(async (req, res) => {
  const receipt = await getStudentFeePaymentReceipt(
    req.user.id,
    req.validated.params.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fee receipt fetched.',
    data: receipt,
  });
});

export const getStudentSingleFeeStatementPdfController = asyncHandler(async (req, res) => {
  const { filename, buffer } = await getStudentSingleFeeStatementPdf(
    req.user.id,
    req.validated.params.id
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
});

export const getStudentDirectoryController = asyncHandler(async (req, res) => {
  const data = await getStudentAuthoritiesAndTeachers(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'School authorities and assigned teachers fetched.',
    data,
  });
});

export const listStudentSupportTicketsController = asyncHandler(async (req, res) => {
  const tickets = await listStudentSupportTickets(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Support tickets fetched.',
    data: { tickets },
  });
});

export const createStudentSupportTicketController = asyncHandler(async (req, res) => {
  const ticket = await createStudentSupportTicket(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Support ticket created.',
    data: { ticket },
  });
});

export const getStudentTicketMessagesController = asyncHandler(async (req, res) => {
  const data = await getSupportTicketMessages({
    ticketId: req.validated.params.id,
    requesterId: req.user.id,
    requesterRole: 'STUDENT',
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ticket conversation fetched.',
    data,
  });
});

export const postStudentTicketMessageController = asyncHandler(async (req, res) => {
  const data = await postSupportTicketMessage({
    ticketId: req.validated.params.id,
    senderId: req.user.id,
    senderRole: 'STUDENT',
    message: req.body.message,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Message sent.',
    data,
  });
});
