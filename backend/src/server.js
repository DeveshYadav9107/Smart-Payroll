import { validateEnvOnStartup, getNumericEnv } from './config/env.js';
import { prisma } from './config/prisma.js';
import {
  startAttendanceScheduler,
  stopAttendanceScheduler,
} from './jobs/attendance.scheduler.js';
import app from './app.js';

async function startServer() {
  const isEnvValid = validateEnvOnStartup();
  if (!isEnvValid) {
    console.log('Server startup halted until required keys in backend/.env are configured.');
    process.exit(1);
  }

  const port = getNumericEnv('PORT');
  if (!port) {
    console.error('Invalid PORT value in backend/.env. Expected a valid numeric port.');
    process.exit(1);
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(
      `[Server] Smart-Payroll backend listening on port ${port} (${process.env.NODE_ENV})`
    );
    startAttendanceScheduler();
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    stopAttendanceScheduler();
    server.close(async () => {
      await prisma.$disconnect();
      console.log('[Server] Closed HTTP server and PostgreSQL connection.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
