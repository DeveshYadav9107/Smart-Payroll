import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/commonSchemas.js';
import {
  createAdminRouteController,
  createAdminStopController,
  deleteAdminRouteController,
  deleteAdminStopController,
  getStudentTransportController,
  listAdminAllocationsController,
  listAdminRoutesController,
  optInStudentTransportController,
  optOutStudentTransportController,
  updateAdminRouteController,
  updateAdminStopController,
} from './transport.controller.js';
import {
  createRouteSchema,
  createStopSchema,
  listAllocationsQuerySchema,
  routeIdParamSchema,
  stopIdParamSchema,
  studentOptInTransportSchema,
  updateRouteSchema,
  updateStopSchema,
} from './transport.schema.js';

export const adminTransportRouter = Router();

adminTransportRouter.get('/routes', listAdminRoutesController);
adminTransportRouter.post('/routes', validate(createRouteSchema), createAdminRouteController);
adminTransportRouter.put(
  '/routes/:id',
  validate(idParamSchema, 'params'),
  validate(updateRouteSchema),
  updateAdminRouteController
);
adminTransportRouter.delete(
  '/routes/:id',
  validate(idParamSchema, 'params'),
  deleteAdminRouteController
);

adminTransportRouter.post(
  '/routes/:routeId/stops',
  validate(routeIdParamSchema, 'params'),
  validate(createStopSchema),
  createAdminStopController
);
adminTransportRouter.put(
  '/stops/:stopId',
  validate(stopIdParamSchema, 'params'),
  validate(updateStopSchema),
  updateAdminStopController
);
adminTransportRouter.delete(
  '/stops/:stopId',
  validate(stopIdParamSchema, 'params'),
  deleteAdminStopController
);

adminTransportRouter.get(
  '/allocations',
  validate(listAllocationsQuerySchema, 'query'),
  listAdminAllocationsController
);

export const studentTransportRouter = Router();

studentTransportRouter.get('/routes', getStudentTransportController);
studentTransportRouter.post(
  '/opt-in',
  validate(studentOptInTransportSchema),
  optInStudentTransportController
);
studentTransportRouter.post('/opt-out', optOutStudentTransportController);
