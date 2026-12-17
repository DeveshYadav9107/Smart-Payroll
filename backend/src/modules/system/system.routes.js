import { Router } from 'express';
import { sendSuccess } from '../../utils/apiResponse.js';

const router = Router();

router.get('/app-config', (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application configuration loaded.',
    data: {
      minAndroidVersion: '1.0.0',
      latestAndroidVersion: '1.0.0',
      forceUpdate: false,
      maintenanceMode: false,
    },
  });
});

export default router;
