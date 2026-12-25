import { dayOf } from "./days";
import type { Stats } from "./stats";

export type Mood = "waving" | "excited" | "worried" | "sad" | "sleepy";

const evening = 19;
const bedtime = 22;
const morning = 5;

/** Full days without an exercise since the last one. */
export function daysAway(activeDays: number[], now: number): number {
  if (activeDays.length === 0) return 0;
  const last = Math.max(...activeDays);
  return Math.max(0, Math.round((dayOf(now) - last) / 86_400_000) - 1);
}

/** How the mascot feels about the learner's work. */
export function moodOf(stats: Pick<Stats, "activeDays" | "streak">, now: number): Mood {
  const { activeDays, streak } = stats;
  const hour = new Date(now).getHours();
  if (activeDays.includes(dayOf(now))) return hour >= bedtime ? "sleepy" : "excited";
  if (hour < morning) return "sleepy";
  if (daysAway(activeDays, now) > 0) return "sad";
  return streak > 0 && hour >= evening ? "worried" : "waving";
}

/** Learned words that earn the mascot its scarf. */
export const scarfWords = 50;
