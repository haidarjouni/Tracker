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

// Noon UTC plus timeZone 'UTC' so the weekday never shifts with the device zone.
// Joining the parts by hand keeps en-GB free of the comma some ICU versions insert.
function formatParts(iso: string, locale: string | undefined, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
    .formatToParts(date)
    .filter((p) => p.type === 'weekday' || p.type === 'day' || p.type === 'month')
    .map((p) => p.value)
    .join(' ');
}

export function formatDayShort(iso: string, locale?: string): string {
  return formatParts(iso, locale, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function relativeDay(iso: string, today: string, locale?: string): string {
  if (iso === today) return 'today';
  if (iso === addDays(today, -1)) return 'yesterday';
  return formatDayShort(iso, locale);
}

export function formatDaySpoken(iso: string, locale?: string): string {
  return formatParts(iso, locale, { weekday: 'long', day: 'numeric', month: 'long' });
}
