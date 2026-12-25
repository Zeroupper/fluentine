/** Midnight at the start of the day. */
export function dayOf(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** By the calendar: a day is not 24 hours when the clocks change. */
export function addDays(ms: number, days: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime();
}

/** 0 is Monday. */
export const weekday = (ms: number): number => (new Date(ms).getDay() + 6) % 7;

/** Midnight at the start of the Monday before. */
export const weekStart = (ms: number): number => addDays(ms, -weekday(ms));
