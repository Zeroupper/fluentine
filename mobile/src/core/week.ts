import type { Skill } from "./answers";
import type { Check } from "./check";
import { addDays, weekday, weekStart } from "./days";

/** What the tutor says at the start of a week, in the learner's language. */
export type Review = {
  summary: string;
  better: string;
  missing: string;
  plan: string;
  tip: string;
};

export type Week = {
  /** Midnight at the start of its Monday. */
  start: number;
  /** The two skills with a day of their own. */
  focus: Skill[];
  /** The days that were done, 0 is Monday. */
  done: number[];
  /** Whether the learner has seen the plan. */
  seen?: boolean;
  review?: Review;
  /** How many days of the week before were done. */
  doneBefore?: number;
};

const testDay = 5;
const focusDays = [1, 3];
/** So soon after a test another one says nothing new. */
const testGap = 3 * 24 * 60 * 60_000;

export type Planned = { day: number; skill: Skill };

/** What each day is about: a small lesson, a skill that needs work, or the
 * test on Saturday. Right after another test, or for someone who has only just
 * begun, that one is a lesson too. */
export function daysOf({ start, focus }: Week, lastCheck?: Check): Skill[] {
  const saturday = addDays(start, testDay);
  const isTooSoon =
    lastCheck !== undefined &&
    saturday - lastCheck.at < testGap &&
    (lastCheck.at < saturday || Object.keys(lastCheck.scores).length === 0);
  return [
    "lesson",
    focus[0],
    "lesson",
    focus[1],
    "lesson",
    isTooSoon ? "lesson" : "exam",
    "lesson",
  ];
}

/** What to do now. A test missed on Saturday waits on Sunday. */
export function plannedFor({ done }: Week, days: Skill[], now: number): Planned {
  const today = weekday(now);
  const isMissed = today > testDay && days[testDay] === "exam" && !done.includes(testDay);
  const day = isMissed ? testDay : today;
  return { day, skill: days[day] };
}

/** The skills asked for, but a day that has come stays what it was. */
export function refocus({ focus }: Week, wished: Skill[], now: number): Skill[] {
  const kept = focus.filter((_, i) => focusDays[i] <= weekday(now));
  return [...new Set([...kept, ...wished, ...focus])].slice(0, 2);
}

export function nextWeek(last: Week | undefined, focus: Skill[], now: number): Week {
  const start = weekStart(now);
  const isBefore = last !== undefined && weekStart(start - 1) === last.start;
  return { start, focus, done: [], ...(isBefore && { doneBefore: last.done.length }) };
}
