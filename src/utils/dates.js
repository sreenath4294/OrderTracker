// Calendar dates stored as plain "YYYY-MM-DD" text, so they never shift with time zones. Pure functions.

export function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(now = new Date()) {
  return toISODate(now);
}

export function isValidISODate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text ?? ''))) return false;
  const [year, month, day] = text.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

// "2026-12-22" -> "22 Dec 2026"
export function formatDate(iso) {
  if (!isValidISODate(iso)) return '';
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
