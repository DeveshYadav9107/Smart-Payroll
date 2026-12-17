import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createHoliday,
  deleteHoliday,
  listHolidays,
  updateHoliday,
} from './holiday.service.js';

export const listHolidaysController = asyncHandler(async (req, res) => {
  const holidays = await listHolidays(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Holidays fetched.',
    data: { holidays },
  });
});

export const createHolidayController = asyncHandler(async (req, res) => {
  const holiday = await createHoliday(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Holiday created successfully.',
    data: { holiday },
  });
});

export const updateHolidayController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const holiday = await updateHoliday(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Holiday updated successfully.',
    data: { holiday },
  });
});

export const deleteHolidayController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const deleted = await deleteHoliday(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Holiday deleted successfully.',
    data: deleted,
  });
});
