import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import { generalApiLimiter } from './middlewares/rateLimit.middleware.js';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware.js';
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import systemRoutes from './modules/system/system.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import staffRoutes from './modules/staff/staff.routes.js';
import studentPortalRoutes from './modules/students/studentPortal.routes.js';
import employeeRoutes from './modules/employees/employee.routes.js';
import holidayRoutes from './modules/holidays/holiday.routes.js';
import payrollRoutes from './modules/payroll/payroll.routes.js';
import { sharedHappeningsRouter } from './modules/happenings/happening.routes.js';

const app = express();

// Trust Render / reverse-proxy headers (X-Forwarded-For, X-Forwarded-Proto) for rate limiting & secure cookies
app.set('trust proxy', 1);

// Security & HTTP hardening
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(hpp());

const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);

// Root probe for default platform health checks
app.get('/', (_req, res) => {
  return res.status(200).json({
    success: true,
    message: 'RMS World School ERP API is running',
    health: '/api/v1/health',
  });
});

app.use('/api/v1', generalApiLimiter);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// API v1 routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/system', systemRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/holidays', holidayRoutes);
app.use('/api/v1/payroll', payrollRoutes);
app.use('/api/v1/staff', staffRoutes);
app.use('/api/v1/student', studentPortalRoutes);
app.use('/api/v1/happenings', sharedHappeningsRouter);

// Fallback & central error handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
