import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  deletePayrollController,
  generatePayrollController,
  getPayrollReceiptController,
  listPayrollController,
  updatePayrollController,
  updatePayrollStatusController,
} from './payroll.controller.js';
import {
  generatePayrollSchema,
  listPayrollQuerySchema,
  updatePayrollSchema,
  updatePayrollStatusSchema,
} from './payroll.schema.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/', validate(listPayrollQuerySchema, 'query'), listPayrollController);
router.post('/generate', validate(generatePayrollSchema), generatePayrollController);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updatePayrollSchema),
  updatePayrollController
);
router.patch(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(updatePayrollStatusSchema),
  updatePayrollStatusController
);
router.get(
  '/:id/receipt',
  validate(idParamSchema, 'params'),
  getPayrollReceiptController
);
router.delete('/:id', validate(idParamSchema, 'params'), deletePayrollController);

export default router;
