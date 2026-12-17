import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createStaffAnnouncement,
  deleteStaffAnnouncement,
  listStaffAnnouncements,
} from './announcement.service.js';

export const listStaffAnnouncementsController = asyncHandler(async (req, res) => {
  const announcements = await listStaffAnnouncements(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Announcements fetched.',
    data: { announcements },
  });
});

export const createStaffAnnouncementController = asyncHandler(async (req, res) => {
  const announcement = await createStaffAnnouncement(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Class announcement posted.',
    data: { announcement },
  });
});

export const deleteStaffAnnouncementController = asyncHandler(async (req, res) => {
  const data = await deleteStaffAnnouncement(req.user.id, req.validated.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Announcement deleted.',
    data,
  });
});
