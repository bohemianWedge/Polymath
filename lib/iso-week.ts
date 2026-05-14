/**
 * ISO 8601 week helpers. Week starts on Monday.
 * Week id format: "YYYY-Www" (e.g., "2026-W20").
 */

export type IsoWeek = { year: number; week: number };

export function isoWeekFromDate(d: Date): IsoWeek {
  // Algorithm from https://en.wikipedia.org/wiki/ISO_week_date
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return { year: date.getUTCFullYear(), week: weekNo };
}

export function weekIdFromDate(d: Date): string {
  const w = isoWeekFromDate(d);
  return formatWeekId(w);
}

export function formatWeekId(w: IsoWeek): string {
  return `${w.year}-W${String(w.week).padStart(2, "0")}`;
}

export function parseWeekId(id: string): IsoWeek | null {
  const m = /^(\d{4})-W(\d{1,2})$/.exec(id);
  if (!m) return null;
  const year = parseInt(m[1], 10);
  const week = parseInt(m[2], 10);
  if (week < 1 || week > 53) return null;
  return { year, week };
}

export function currentWeekId(): string {
  return weekIdFromDate(new Date());
}

/** Returns Monday 00:00 and Sunday 23:59:59 (local time) of the given ISO week. */
export function weekRange(id: string): { from: Date; to: Date } | null {
  const w = parseWeekId(id);
  if (!w) return null;
  // Jan 4 is always in week 1 per ISO
  const jan4 = new Date(w.year, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const week1Mon = new Date(jan4);
  week1Mon.setDate(jan4.getDate() - (jan4Day - 1));
  const mon = new Date(week1Mon);
  mon.setDate(week1Mon.getDate() + (w.week - 1) * 7);
  mon.setHours(0, 0, 0, 0);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  sun.setHours(23, 59, 59, 999);
  return { from: mon, to: sun };
}

export function addWeeks(id: string, delta: number): string {
  const range = weekRange(id);
  if (!range) return id;
  const monday = new Date(range.from);
  monday.setDate(monday.getDate() + delta * 7);
  return weekIdFromDate(monday);
}

export function prevWeekId(id: string): string {
  return addWeeks(id, -1);
}

export function nextWeekId(id: string): string {
  return addWeeks(id, 1);
}

const MONTHS_FR = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

export function formatWeekRangeShort(id: string): string {
  const r = weekRange(id);
  if (!r) return id;
  const f = r.from;
  const t = r.to;
  const sameMonth = f.getMonth() === t.getMonth();
  const sameYear = f.getFullYear() === t.getFullYear();
  if (sameMonth) {
    return `${f.getDate()} – ${t.getDate()} ${MONTHS_FR[t.getMonth()]} ${t.getFullYear()}`;
  }
  if (sameYear) {
    return `${f.getDate()} ${MONTHS_FR[f.getMonth()]} – ${t.getDate()} ${MONTHS_FR[t.getMonth()]} ${t.getFullYear()}`;
  }
  return `${f.getDate()} ${MONTHS_FR[f.getMonth()]} ${f.getFullYear()} – ${t.getDate()} ${MONTHS_FR[t.getMonth()]} ${t.getFullYear()}`;
}

export function formatWeekLabel(id: string): string {
  const w = parseWeekId(id);
  if (!w) return id;
  return `Semaine ${w.week} · ${w.year}`;
}

export function isCurrentWeek(id: string): boolean {
  return id === currentWeekId();
}

export function isFutureWeek(id: string): boolean {
  const a = parseWeekId(id);
  const b = parseWeekId(currentWeekId());
  if (!a || !b) return false;
  if (a.year !== b.year) return a.year > b.year;
  return a.week > b.week;
}
