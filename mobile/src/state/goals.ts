import { courseSetting, setCourseSetting } from "../data/settings";
import { useApp } from "./app";

export const reasons = [
  "Travel",
  "Work",
  "Family and friends",
  "Living in the country",
  "School or an exam",
  "For fun",
] as const;
export type Reason = (typeof reasons)[number];

/** Minutes a day. */
export const dailyMinutes = [5, 10, 20] as const;
export type DailyMinutes = (typeof dailyMinutes)[number];

/** Why the learner learns this language, and how much time they have for it. */
export type Goals = { why: Reason[]; minutes: DailyMinutes; at: number };

const askAgainAfter = 28 * 24 * 60 * 60_000;

export function goals(): Goals | undefined {
  const saved = courseSetting(useApp.getState().db, "goals");
  return saved ? (JSON.parse(saved) as Goals) : undefined;
}

export const saveGoals = (chosen: Omit<Goals, "at">) =>
  setCourseSetting(useApp.getState().db, "goals", JSON.stringify({ ...chosen, at: Date.now() }));

/** Life changes, so the tutor asks every four weeks. */
export const shouldAskGoals = (now = Date.now()) => now - (goals()?.at ?? 0) > askAgainAfter;

/** For the AI to read. */
export function goalsRecord(): string {
  const known = goals();
  if (!known) return "";
  return `Learns for: ${known.why.join(", ").toLowerCase()}. Has ${known.minutes} minutes a day.`;
}

/** How long a lesson is, against one of ten minutes. */
export const lessonSize = () => (goals()?.minutes ?? 10) / 10;
