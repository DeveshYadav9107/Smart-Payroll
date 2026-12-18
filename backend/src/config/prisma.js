import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__smartPayrollPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    transactionOptions: {
      maxWait: 15000,
      timeout: 30000,
    },
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__smartPayrollPrisma = prisma;
}

/**
 * Verifies live connectivity to PostgreSQL via Prisma.
 */
export async function checkDatabaseConnection() {
  await prisma.$queryRaw`SELECT 1`;
  return true;
}
