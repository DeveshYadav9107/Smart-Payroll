import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  deletePayrollRecord,
  generatePayroll,
  getAdminPayrollReceipt,
  listPayrollRecords,
  updatePayrollAmounts,
  updatePayrollStatus,
} from './payroll.service.js';

export const listPayrollController = asyncHandler(async (req, res) => {
  const records = await listPayrollRecords(req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payroll records fetched.',
    data: { records },
  });
});

export const generatePayrollController = asyncHandler(async (req, res) => {
  const result = await generatePayroll(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Generated ${result.generatedCount} payroll record(s), skipped ${result.skippedCount}.`,
    data: result,
  });
});

export const updatePayrollController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const record = await updatePayrollAmounts(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payroll deductions and allowances updated.',
    data: { record },
  });
});

export const updatePayrollStatusController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const record = await updatePayrollStatus(id, req.body.status);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Payroll marked as ${record.status}.`,
    data: { record },
  });
});

export const getPayrollReceiptController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const receipt = await getAdminPayrollReceipt(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payslip receipt fetched.',
    data: receipt,
  });
});

export const deletePayrollController = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  const deleted = await deletePayrollRecord(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payroll record deleted.',
    data: deleted,
  });
});
