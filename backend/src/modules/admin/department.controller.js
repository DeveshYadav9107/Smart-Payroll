import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createDepartment,
  deleteDepartment,
  listDepartments,
  updateDepartment,
} from './department.service.js';

export const listDepartmentsController = asyncHandler(async (req, res) => {
  const departments = await listDepartments(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Departments fetched.',
    data: { departments },
  });
});

export const createDepartmentController = asyncHandler(async (req, res) => {
  const department = await createDepartment(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Department created successfully.',
    data: { department },
  });
});

export const updateDepartmentController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const department = await updateDepartment(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Department updated successfully.',
    data: { department },
  });
});

export const deleteDepartmentController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const deleted = await deleteDepartment(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Department deleted successfully.',
    data: deleted,
  });
});
