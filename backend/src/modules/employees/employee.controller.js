import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  createEmployee,
  deleteEmployee,
  getEmployeeById,
  listEmployees,
  toggleEmployeeStatus,
  updateEmployee,
  uploadEmployeePhoto,
} from './employee.service.js';

export const listEmployeesController = asyncHandler(async (req, res) => {
  const data = await listEmployees(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employees fetched.',
    data,
  });
});

export const getEmployeeByIdController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const employee = await getEmployeeById(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee details fetched.',
    data: { employee },
  });
});

export const createEmployeeController = asyncHandler(async (req, res) => {
  const employee = await createEmployee(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Employee created successfully.',
    data: { employee },
  });
});

export const updateEmployeeController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const employee = await updateEmployee(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee updated successfully.',
    data: { employee },
  });
});

export const uploadEmployeePhotoController = asyncHandler(async (req, res) => {
  const employee = await uploadEmployeePhoto(req.validated.params.id, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee photo updated successfully.',
    data: { employee },
  });
});

export const toggleEmployeeStatusController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const employee = await toggleEmployeeStatus(id, req.body.isActive);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Employee ${employee.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { employee },
  });
});

export const deleteEmployeeController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const deleted = await deleteEmployee(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Employee deleted successfully.',
    data: deleted,
  });
});
