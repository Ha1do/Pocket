import type { Locale } from "date-fns";
import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import type { DayOfWeek, ScheduleEntry } from "../api/types";
import type { Messages } from "../i18n/en";

export const DAYS: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

/** A known Monday; adding the weekday index gives a date with that weekday. */
const REFERENCE_MONDAY = new Date(2024, 0, 1);

/** "MONDAY" -> "Mo" / "пн" in the given locale (two letters, like calendars) */
export const dayShort = (day: DayOfWeek, locale: Locale) =>
  format(addDays(REFERENCE_MONDAY, DAYS.indexOf(day)), "EEEEEE", { locale });

/** Local date -> "yyyy-MM-dd" (never use toISOString: it shifts to UTC). */
export const toISODate = (date: Date) => format(date, "yyyy-MM-dd");
export const todayISO = () => toISODate(new Date());

export function dayOfWeek(date: Date): DayOfWeek {
  // getDay(): 0 = Sunday
  return DAYS[(date.getDay() + 6) % 7]!;
}

export function weekDays(anchor: Date): Date[] {
  const monday = startOfWeek(anchor, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** "09:30:00" -> 570 */
export function minutesOf(time: string): number {
  const [h = "0", m = "0"] = time.split(":");
  return Number(h) * 60 + Number(m);
}

/** "09:30:00" -> "09:30" */
export const shortTime = (time: string | null | undefined) => (time ? time.slice(0, 5) : "");

export function formatDuration(minutes: number, t: Messages): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t.time.minutes(m);
  return m === 0 ? t.time.hours(h) : t.time.hoursMinutes(h, m);
}

export function occursOn(entry: ScheduleEntry, date: Date): boolean {
  if (entry.dayOfWeek !== dayOfWeek(date)) return false;
  const iso = toISODate(date);
  if (entry.validFrom && iso < entry.validFrom) return false;
  if (entry.validUntil && iso > entry.validUntil) return false;
  return true;
}

/** Whole days from today until `iso` (negative = in the past). */
export const daysFromToday = (iso: string) => differenceInCalendarDays(parseISO(iso), new Date());

/** "today" / "tomorrow" / "Friday" / "27 Nov" */
export function relativeDay(iso: string, t: Messages, locale: Locale): string {
  const diff = daysFromToday(iso);
  if (diff === 0) return t.time.today;
  if (diff === 1) return t.time.tomorrow;
  if (diff === -1) return t.time.yesterday;
  if (diff > 1 && diff < 7) return format(parseISO(iso), "EEEE", { locale });
  return format(parseISO(iso), "d MMM", { locale });
}
