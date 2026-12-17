import { AppError } from '../middlewares/error.middleware.js';

/**
 * Ensures every provided login identifier (email, staffId, studentCode, rollNumber)
 * is unique across Admin, Employee, and Student tables so unified login is unambiguous.
 */
export async function assertIdentifiersGloballyUnique(
  db,
  identifiers,
  { excludeRole = null, excludeId = null } = {}
) {
  const uniqueValues = [];
  const seen = new Set();

  for (const raw of identifiers) {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueValues.push(val);
    }
  }

  for (const val of uniqueValues) {
    const [adminHit, staffHit, studentHit] = await Promise.all([
      db.admin.findFirst({
        where: {
          email: { equals: val, mode: 'insensitive' },
          ...(excludeRole === 'ADMIN' && excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      }),
      db.employee.findFirst({
        where: {
          OR: [
            { email: { equals: val, mode: 'insensitive' } },
            { staffId: { equals: val, mode: 'insensitive' } },
          ],
          ...(excludeRole === 'STAFF' && excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      }),
      db.student.findFirst({
        where: {
          OR: [
            { email: { equals: val, mode: 'insensitive' } },
            { studentCode: { equals: val, mode: 'insensitive' } },
            { rollNumber: { equals: val, mode: 'insensitive' } },
          ],
          ...(excludeRole === 'STUDENT' && excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      }),
    ]);

    if (adminHit) {
      throw new AppError(
        `Identifier '${val}' is already in use by an Administrator account.`,
        409
      );
    }
    if (staffHit) {
      throw new AppError(
        `Identifier '${val}' is already in use by a Staff account.`,
        409
      );
    }
    if (studentHit) {
      throw new AppError(
        `Identifier '${val}' is already in use by a Student account.`,
        409
      );
    }
  }
}
