import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createDepartmentController,
  deleteDepartmentController,
  listDepartmentsController,
  updateDepartmentController,
} from './department.controller.js';
import {
  createDepartmentSchema,
  listDepartmentsQuerySchema,
  updateDepartmentSchema,
} from './department.schema.js';

const router = Router();

router.get('/', validate(listDepartmentsQuerySchema, 'query'), listDepartmentsController);
router.post('/', validate(createDepartmentSchema), createDepartmentController);
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateDepartmentSchema),
  updateDepartmentController
);
router.delete('/:id', validate(idParamSchema, 'params'), deleteDepartmentController);

export default router;
