const pad = (n: number) => String(n).padStart(2, '0');

// Local calendar day, not UTC: the user logs "today" by their own clock.
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// UTC arithmetic keeps calendar days intact across DST changes.
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// Building a formatter is costly; History calls this per row. Keys are locale x a few fixed option sets.
const formatters = new Map<string, Intl.DateTimeFormat>();

// Noon UTC plus timeZone 'UTC' so the weekday never shifts with the device zone.
// Keeps every locale literal (de "24.", ja "月"), drops only the comma some ICU versions insert.
function formatParts(iso: string, locale: string | undefined, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(`${iso}T12:00:00Z`);
  const key = `${locale ?? ''}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    formatters.set(key, formatter);
  }
  return formatter
    .formatToParts(date)
    .map((p) => p.value)
    .join('')
    .replace(/,/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SHORT: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
const LONG: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };

// Dates from earlier years name their year; the current year is implied.
const withYear = (iso: string, today: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions =>
  iso.slice(0, 4) === today.slice(0, 4) ? options : { ...options, year: 'numeric' };

const namedDay = (iso: string, today: string): string | null => {
  if (iso === today) return 'today';
  if (iso === addDays(today, -1)) return 'yesterday';
  return null;
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatDayShort(iso: string, locale?: string): string {
  return formatParts(iso, locale, SHORT);
}

export function relativeDay(iso: string, today: string, locale?: string): string {
  return namedDay(iso, today) ?? formatParts(iso, locale, withYear(iso, today, SHORT));
}

export function formatDaySpoken(iso: string, locale?: string): string {
  return formatParts(iso, locale, LONG);
}

// History list: "Today", "Yesterday", "Mon 30 Nov", "Mon 30 Nov 2025".
export function historyDay(iso: string, today: string, locale?: string): string {
  return capitalise(relativeDay(iso, today, locale));
}

// TalkBack form of the same words: "Monday 30 November 2025".
export function historyDaySpoken(iso: string, today: string, locale?: string): string {
  const named = namedDay(iso, today);
  return named ? capitalise(named) : formatParts(iso, locale, withYear(iso, today, LONG));
}

// "December 2026", the month header of the History list.
export function formatMonthYear(iso: string, locale?: string): string {
  return formatParts(iso, locale, { month: 'long', year: 'numeric' });
}
