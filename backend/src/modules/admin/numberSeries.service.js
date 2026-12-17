import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middlewares/error.middleware.js';
import { formatSeriesValue } from '../../utils/numberSeries.js';

function withNextPreview(series) {
  return {
    ...series,
    nextPreview: formatSeriesValue({
      prefix: series.prefix,
      currentNumber: series.currentNumber + 1,
      paddingLength: series.paddingLength,
      suffix: series.suffix,
    }),
  };
}

export async function listNumberSeries() {
  const list = await prisma.numberSeries.findMany({
    orderBy: { moduleName: 'asc' },
  });
  return list.map(withNextPreview);
}

export async function createNumberSeries(data) {
  const created = await prisma.numberSeries.create({ data });
  return withNextPreview(created);
}

export async function updateNumberSeries(id, data) {
  const existing = await prisma.numberSeries.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Number series not found.', 404);
  }

  const updated = await prisma.numberSeries.update({
    where: { id },
    data,
  });
  return withNextPreview(updated);
}

export async function deleteNumberSeries(id) {
  const existing = await prisma.numberSeries.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Number series not found.', 404);
  }

  await prisma.numberSeries.delete({ where: { id } });
  return { id };
}
