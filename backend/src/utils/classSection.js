/**
 * Canonical class & section normalization helpers.
 * Trims whitespace, collapses internal spaces, normalizes casing, and strips
 * redundant "Class " / "Grade " / "Std " prefixes when comparing.
 */
export function normalizeClassName(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^(class|grade|std\.?)\s+/i, '')
    .trim()
    .toUpperCase();
}

export function normalizeSection(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^sec\.?\s+/i, '')
    .trim()
    .toUpperCase();
}

export function normalizeClassSection(className, section) {
  const normalizedClass = normalizeClassName(className);
  const normalizedSection = normalizeSection(section);
  return {
    className: normalizedClass,
    section: normalizedSection,
    key: `${normalizedClass}::${normalizedSection}`,
  };
}

export function isSameClassSection(a, b) {
  if (!a || !b) return false;
  return (
    normalizeClassName(a.className) === normalizeClassName(b.className) &&
    normalizeSection(a.section) === normalizeSection(b.section)
  );
}

export function getClassNameVariants(value) {
  const raw = String(value || '').trim().replace(/\s+/g, ' ');
  const bare = raw.replace(/^(class|grade|std\.?)\s+/i, '').trim();
  const variants = new Set();
  if (raw) variants.add(raw);
  if (bare) {
    variants.add(bare);
    variants.add(`Class ${bare}`);
    variants.add(`CLASS ${bare}`);
  }
  return Array.from(variants);
}

export function getSectionVariants(value) {
  const raw = String(value || '').trim().replace(/\s+/g, ' ');
  const bare = normalizeSection(raw);
  const variants = new Set();
  if (raw) variants.add(raw);
  if (bare) {
    variants.add(bare);
    variants.add(`Sec ${bare}`);
  }
  return Array.from(variants);
}

export function buildClassSectionPrismaOr(pairs) {
  const conditions = [];
  for (const pair of pairs) {
    const classVariants = getClassNameVariants(pair.className);
    const sectionVariants = pair.section ? getSectionVariants(pair.section) : [];
    for (const c of classVariants) {
      if (sectionVariants.length > 0) {
        for (const s of sectionVariants) {
          conditions.push({
            className: { equals: c, mode: 'insensitive' },
            section: { equals: s, mode: 'insensitive' },
          });
        }
      } else {
        conditions.push({
          className: { equals: c, mode: 'insensitive' },
        });
      }
    }
  }
  return conditions;
}
