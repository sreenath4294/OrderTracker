// Text helpers for search and sorting. Pure functions.

export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

/**
 * True when the query appears in any of the fields (case-insensitive).
 * A query of 3+ digits also matches phone numbers typed with spaces or dashes.
 */
export function matchesQuery(query, fields) {
  const needle = normalizeText(query);
  if (!needle) return true;

  const needleDigits = digitsOnly(query);
  const compareDigits = needleDigits.length >= 3 && needleDigits.length === needle.replace(/[\s+-]/g, '').length;

  return fields.some((field) => {
    if (normalizeText(field).includes(needle)) return true;
    return compareDigits && digitsOnly(field).includes(needleDigits);
  });
}

export function sortByName(list) {
  return [...list].sort((a, b) =>
    String(a.name ?? '').localeCompare(String(b.name ?? ''), 'en', { sensitivity: 'base' }),
  );
}
