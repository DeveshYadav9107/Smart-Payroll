import { z } from 'zod';
import { emptyStringToNull } from '../../utils/commonSchemas.js';

export const routeIdParamSchema = z.object({
  routeId: z.string().trim().min(1, 'Route ID is required'),
});

export const stopIdParamSchema = z.object({
  stopId: z.string().trim().min(1, 'Stop ID is required'),
});

export const createRouteSchema = z.object({
  routeCode: z.string({ required_error: 'Route code is required' }).trim().min(2).max(30),
  routeName: z.string({ required_error: 'Route name is required' }).trim().min(2).max(150),
  campusName: z.string({ required_error: 'Campus name is required' }).trim().min(2).max(100),
  vehicleNumber: emptyStringToNull(z.string().trim().max(40)),
  driverName: emptyStringToNull(z.string().trim().max(100)),
  driverPhone: emptyStringToNull(z.string().trim().max(30)),
  attendantName: emptyStringToNull(z.string().trim().max(100)),
  capacity: z.coerce.number().int().min(1).max(200).default(40),
  isActive: z.boolean().optional().default(true),
});

export const updateRouteSchema = createRouteSchema;

export const createStopSchema = z.object({
  stopName: z.string({ required_error: 'Stop name is required' }).trim().min(2).max(120),
  pickupTime: z.string({ required_error: 'Pickup time is required' }).trim().min(2).max(30),
  dropTime: z.string({ required_error: 'Drop time is required' }).trim().min(2).max(30),
  distanceKm: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.coerce.number().min(0).max(500).nullable().optional()
  ),
  monthlyFee: z.coerce.number().min(0, 'Monthly fee cannot be negative'),
  sequenceOrder: z.coerce.number().int().min(1).max(200).default(1),
  isActive: z.boolean().optional().default(true),
});

export const updateStopSchema = createStopSchema;

export const listAllocationsQuerySchema = z.object({
  routeId: z.string().trim().optional(),
  status: z.enum(['ACTIVE', 'OPTED_OUT']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const studentOptInTransportSchema = z.object({
  routeId: z.string({ required_error: 'Route is required' }).trim().min(1),
  stopId: z.string({ required_error: 'Stop is required' }).trim().min(1),
  billingCycle: z.enum(['MONTHLY', 'QUARTERLY']).default('MONTHLY'),
});
