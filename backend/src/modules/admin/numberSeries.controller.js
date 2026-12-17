import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createNumberSeries,
  deleteNumberSeries,
  listNumberSeries,
  updateNumberSeries,
} from './numberSeries.service.js';

export const listNumberSeriesController = asyncHandler(async (_req, res) => {
  const series = await listNumberSeries();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Number series fetched.',
    data: { series },
  });
});

export const createNumberSeriesController = asyncHandler(async (req, res) => {
  const item = await createNumberSeries(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Number series created successfully.',
    data: { series: item },
  });
});

export const updateNumberSeriesController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const item = await updateNumberSeries(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Number series updated successfully.',
    data: { series: item },
  });
});

export const deleteNumberSeriesController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const deleted = await deleteNumberSeries(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Number series deleted successfully.',
    data: deleted,
  });
});
