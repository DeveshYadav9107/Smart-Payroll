import { AppError } from '../middlewares/error.middleware.js';

/**
 * Formats a number series value into its configured string representation.
 */
export function formatSeriesValue({ prefix = '', currentNumber = 0, paddingLength = 4, suffix = '' }) {
  const numericPart = String(Math.max(0, Number(currentNumber) || 0)).padStart(
    Math.max(1, Number(paddingLength) || 1),
    '0'
  );
  return `${prefix}${numericPart}${suffix || ''}`;
}

/**
 * Atomically increments a NumberSeries record inside a Prisma transaction
 * and returns the formatted identifier (e.g. TCH-1002).
 *
 * Accepts either the root PrismaClient or an active transaction client (tx).
 */
export async function generateNextNumber(prismaClient, moduleName, options = {}) {
  const normalizedModule = String(moduleName || '').trim().toUpperCase();
  if (!normalizedModule) {
    throw new AppError('Number series moduleName is required.', 400);
  }

  const runIncrement = async (tx) => {
    let series = await tx.numberSeries.findUnique({
      where: { moduleName: normalizedModule },
    });

    if (!series && options.fallback) {
      const fb = options.fallback;
      series = await tx.numberSeries.create({
        data: {
          moduleName: normalizedModule,
          prefix: fb.prefix ?? `${normalizedModule.slice(0, 3)}-`,
          currentNumber: fb.currentNumber ?? 1000,
          paddingLength: fb.paddingLength ?? 4,
          suffix: fb.suffix ?? null,
          isActive: true,
        },
      });
    }

    if (!series) {
      throw new AppError(
        `Number series '${normalizedModule}' is not configured yet. Please configure it in Number Series setup.`,
        400
      );
    }

    if (!series.isActive) {
      throw new AppError(
        `Number series '${normalizedModule}' is currently inactive.`,
        400
      );
    }

    const updated = await tx.numberSeries.update({
      where: { id: series.id },
      data: {
        currentNumber: {
          increment: 1,
        },
      },
    });

    return formatSeriesValue(updated);
  };

  if (typeof prismaClient.$transaction === 'function') {
    return prismaClient.$transaction((tx) => runIncrement(tx));
  }

  return runIncrement(prismaClient);
}
