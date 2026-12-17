import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRoles } from '../../middlewares/rbac.middleware.js';
import { uploadPhotoMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createEmployeeController,
  deleteEmployeeController,
  getEmployeeByIdController,
  listEmployeesController,
  toggleEmployeeStatusController,
  updateEmployeeController,
  uploadEmployeePhotoController,
} from './employee.controller.js';
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  toggleEmployeeStatusSchema,
  updateEmployeeSchema,
} from './employee.schema.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/', validate(listEmployeesQuerySchema, 'query'), listEmployeesController);
router.get('/:id', validate(idParamSchema, 'params'), getEmployeeByIdController);
router.post('/', validate(createEmployeeSchema), createEmployeeController);
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateEmployeeSchema),
  updateEmployeeController
);
router.post(
  '/:id/photo',
  validate(idParamSchema, 'params'),
  uploadPhotoMemory.single('photo'),
  uploadEmployeePhotoController
);
router.patch(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(toggleEmployeeStatusSchema),
  toggleEmployeeStatusController
);
router.delete('/:id', validate(idParamSchema, 'params'), deleteEmployeeController);

export default router;
