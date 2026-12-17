import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createNumberSeriesController,
  deleteNumberSeriesController,
  listNumberSeriesController,
  updateNumberSeriesController,
} from './numberSeries.controller.js';
import {
  createNumberSeriesSchema,
  updateNumberSeriesSchema,
} from './numberSeries.schema.js';

const router = Router();

router.get('/', listNumberSeriesController);
router.post('/', validate(createNumberSeriesSchema), createNumberSeriesController);
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateNumberSeriesSchema),
  updateNumberSeriesController
);
router.delete(
  '/:id',
  validate(idParamSchema, 'params'),
  deleteNumberSeriesController
);

export default router;
