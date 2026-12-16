import { Router } from 'express';
import { checkDatabaseConnection } from '../../config/prisma.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await checkDatabaseConnection();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Smart-Payroll API is healthy',
      data: {
        status: 'ok',
        database: 'connected',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    return sendError(res, {
      statusCode: 503,
      message: 'Service unavailable: database connection failed',
      data: {
        status: 'degraded',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      },
      errors:
        process.env.NODE_ENV === 'production'
          ? null
          : [{ detail: err.message }],
    });
  }
});

export default router;
