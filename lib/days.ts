import { dayKey } from "./storage";

/** Move a YYYY-MM-DD key by a number of days. */
export function shiftDay(key: string, by: number): string {
  const d = new Date(`${key}T12:00:00`);
  d.setDate(d.getDate() + by);
  return dayKey(d);
}

/** "Vandaag", "Gisteren" or e.g. "ma 30 nov". */
export function dayLabel(key: string, today: string): string {
  if (key === today) return "Vandaag";
  if (key === shiftDay(today, -1)) return "Gisteren";
  return new Date(`${key}T12:00:00`).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" });
}
