export function formatInr(value, { decimals = 2 } = {}) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '₹0.00';
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatUtcDate(value, fallback = '—') {
  if (!value) return fallback;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDayAndUtcDate(value) {
  if (!value) return { day: '-', date: '—' };
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { day: '-', date: '—' };
  return {
    day: d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }),
    date: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

export function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RMS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getExamCountdown(examDate) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const d = new Date(examDate);
  if (Number.isNaN(d.getTime())) {
    return { label: 'TBA', tone: 'neutral', isUpcoming: false };
  }
  const examUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const diffDays = Math.round((examUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { label: 'Completed', tone: 'neutral', isUpcoming: false };
  if (diffDays === 0) return { label: 'Today', tone: 'danger', isUpcoming: true };
  if (diffDays === 1) return { label: 'Tomorrow', tone: 'warning', isUpcoming: true };
  return { label: `In ${diffDays} days`, tone: 'gold', isUpcoming: true };
}
