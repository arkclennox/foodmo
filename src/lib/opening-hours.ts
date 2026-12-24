/**
 * Opening hours arrive from the API in several shapes: "10:00-22:00" per day,
 * { open, close } per day, a list of ranges per day, or one free-text line.
 * Everything public-facing reads them through here, so an unexpected shape can
 * never break a page (and with it the whole static build).
 */
const DAY_LABELS: Record<string, string> = {
  monday: 'Senin',
  tuesday: 'Selasa',
  wednesday: 'Rabu',
  thursday: 'Kamis',
  friday: 'Jumat',
  saturday: 'Sabtu',
  sunday: 'Minggu',
  mon: 'Senin',
  tue: 'Selasa',
  wed: 'Rabu',
  thu: 'Kamis',
  fri: 'Jumat',
  sat: 'Sabtu',
  sun: 'Minggu',
};

export type OpeningHoursRow = { label: string; hours: string };

function rangeText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(rangeText).filter(Boolean).join(', ');
  if (value && typeof value === 'object') {
    const { open, close } = value as { open?: unknown; close?: unknown };
    if (typeof open === 'string' && typeof close === 'string' && open && close) {
      return `${open}-${close}`;
    }
  }
  return '';
}

/** Rows to display; `label` is empty when the source is a free-text line. */
export function parseOpeningHours(raw: string | null | undefined): OpeningHoursRow[] {
  const text = raw?.trim();
  if (!text) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return /^[[{]/.test(text) ? [] : [{ label: '', hours: text }];
  }
  if (typeof parsed === 'string') return parsed.trim() ? [{ label: '', hours: parsed.trim() }] : [];
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
  return Object.entries(parsed)
    .map(([day, value]) => ({
      label: DAY_LABELS[day.toLowerCase()] ?? day,
      hours: rangeText(value),
    }))
    // Some imported rows hold a broken time such as "00:00-No:ne".
    .filter((row) => row.hours && !/no:?ne/i.test(row.hours));
}

/** One-line summary for list cards. */
export function summarizeHours(raw: string | null | undefined): string | null {
  const rows = parseOpeningHours(raw);
  if (rows.length === 0) return null;
  const [first] = rows;
  if (rows.length === 7 && rows.every((r) => r.hours === first.hours)) {
    return `Setiap hari ${first.hours}`;
  }
  return first.label ? `${first.label} ${first.hours}` : first.hours;
}
