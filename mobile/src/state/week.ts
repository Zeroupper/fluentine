import { weekReview } from "../ai/review";
import type { Skill } from "../core/answers";
import { checksRecord, planSkills, weakestFirst } from "../core/check";
import { weekStart } from "../core/days";
import { openMistakes, studentRecord } from "../core/record";
import { daysOf, nextWeek, plannedFor, refocus, type Week } from "../core/week";
import { courseSetting, setCourseSetting } from "../data/settings";
import { micWorks } from "../device/microphone";
import { useApp } from "./app";
import { allChecks } from "./checks";
import { goalsRecord } from "./goals";

const mistakesToRead = 30;
/** The AI writes the exercises for these. */
const needKey: Skill[] = ["reading", "listening", "writing"];

const canDo = (skill: Skill) =>
  skill === "speaking"
    ? micWorks()
    : useApp.getState().hasKey || !needKey.includes(skill);

const save = (week: Week) =>
  setCourseSetting(useApp.getState().db, "week", JSON.stringify(week));

function weakest(now: number): Skill[] {
  const { answers, level } = useApp.getState();
  const known = { checks: allChecks(), answers, level };
  return weakestFirst(planSkills.filter(canDo), known, now).slice(0, 2);
}

/** This week, planned the first time it is asked for. */
export function currentWeek(now = Date.now()): Week {
  const saved = courseSetting(useApp.getState().db, "week");
  const last = saved ? (JSON.parse(saved) as Week) : undefined;
  if (last?.start === weekStart(now)) return last;
  const week = nextWeek(last, weakest(now), now);
  save(week);
  return week;
}

/** This week with what each day is about and what to do now. A lesson stands in
 * for what this phone cannot do at the moment. */
export function weekPlan(now = Date.now()) {
  const week = currentWeek(now);
  const days = daysOf(week, allChecks().at(-1)).map((skill) => (canDo(skill) ? skill : "lesson"));
  const planned = plannedFor(week, days, now);
  return { week, days, planned, isDone: week.done.includes(planned.day) };
}

export type WeekPlan = ReturnType<typeof weekPlan>;

/** The day is done when what was planned for it is. */
export function tickDay(skill: Skill) {
  const { week, planned, isDone } = weekPlan();
  if (planned.skill === skill && !isDone) save({ ...week, done: [...week.done, planned.day] });
}

export const markSeen = () => save({ ...currentWeek(), seen: true });

/** After a level check: what the tutor said before was about another level. */
export const planAgain = () =>
  save({ ...currentWeek(), focus: weakest(Date.now()), review: undefined });

/** Practice, mistakes, tests and how much of last week was done, for the AI. */
export function learnerRecord(now = Date.now()): string {
  const { answers, level } = useApp.getState();
  const mistakes = openMistakes(answers).slice(0, mistakesToRead);
  const { doneBefore } = currentWeek(now);
  return [
    studentRecord({ answers, mistakes, level, goals: goalsRecord() }, now),
    checksRecord(allChecks(), now),
    doneBefore === undefined ? "" : `Days of last week's plan that were done: ${doneBefore}/7`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Has the tutor look back and plan the week. */
export async function writeReview() {
  const { db } = useApp.getState();
  const { start } = currentWeek();
  const { focus, ...review } = await weekReview(learnerRecord());
  const week = currentWeek();
  // Meanwhile it can be another course, or another week.
  if (useApp.getState().db !== db || week.start !== start) return;
  save({ ...week, review, focus: refocus(week, focus.filter(canDo), Date.now()) });
}
