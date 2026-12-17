/**
 * Converts a Date or YYYY-MM-DD string into a UTC midnight Date object
 * compatible with PostgreSQL @db.Date columns.
 */
export function toUtcDateOnly(input) {
  if (!input) return null;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (ymdMatch) {
      const year = Number(ymdMatch[1]);
      const month = Number(ymdMatch[2]) - 1;
      const day = Number(ymdMatch[3]);
      return new Date(Date.UTC(year, month, day));
    }
  }

  const parsed = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
}

export function getTodayUtcDate() {
  return toUtcDateOnly(new Date());
}

export function toUtcDateKey(dateValue) {
  const d = toUtcDateOnly(dateValue);
  return d ? d.toISOString().slice(0, 10) : '';
}

export function getMonthBoundsUtc(month, year) {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start, end, totalDaysInMonth: end.getUTCDate() };
}

/**
 * Enumerates every UTC midnight Date from fromDate through toDate inclusive.
 */
export function enumerateUtcDates(fromDate, toDate) {
  const start = toUtcDateOnly(fromDate);
  const end = toUtcDateOnly(toDate);
  if (!start || !end || end < start) {
    return [];
  }

  const dates = [];
  let cursor = start;
  while (cursor <= end) {
    dates.push(cursor);
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
  }
  return dates;
}

export function calculateWorkHours(punchInTime, punchOutTime) {
  if (!punchInTime || !punchOutTime) return null;
  const start = new Date(punchInTime).getTime();
  const end = new Date(punchOutTime).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return null;
  }
  const hours = (end - start) / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
}

/**
 * Counts working days in a month excluding Sundays and non-optional Holidays.
 */
export function countWorkingDaysInMonth(month, year, holidayDates = []) {
  const { start, end } = getMonthBoundsUtc(month, year);
  const holidayKeys = new Set(holidayDates.map((d) => toUtcDateKey(d)));
  let workingDays = 0;

  for (const day of enumerateUtcDates(start, end)) {
    if (day.getUTCDay() === 0) continue; // Sunday
    if (holidayKeys.has(toUtcDateKey(day))) continue;
    workingDays += 1;
  }

  return workingDays;
}

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}
