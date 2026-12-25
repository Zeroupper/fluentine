import type { Answer, Skill } from "./answers";
import { dayOf } from "./days";
import { examResult, type ExamAttempt } from "./exam";
import { levels, type Level } from "./level";
import { sectionSkills, skillOf } from "./record";
import { levelAfter, levelBefore } from "./speaking";
import { firstTryScore } from "./weak-spots";

/** How well each skill went, in percent, when it was tested at one level. */
export type Check = { at: number; level: Level; scores: Partial<Record<Skill, number>> };

/** What a day of the week can be about. */
export const planSkills = [
  "speaking",
  "listening",
  "reading",
  "writing",
  "grammar",
  "words",
] as const satisfies Skill[];

/** Enough right to go on to the next level in the first check. */
export const passPercent = 70;
const tooEasyPercent = 85;
const tooHardPercent = 40;
/** Where a skill nobody has tested yet is ranked. */
const unknownPercent = 50;
const enoughAnswers = 5;
const twoWeeks = 14 * 24 * 60 * 60_000;

const mean = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

/** The share right first time, by skill. */
export const scoresOf = (answers: Answer[]): Check["scores"] =>
  Object.fromEntries(
    [...firstTryScore(answers, 0, Infinity).bySkill].map(([skill, { right, total }]) => [
      skill,
      Math.round((right / total) * 100),
    ]),
  );

/** Every marked exam also says how good each skill is. */
export const examCheck = (attempt: ExamAttempt, at: number): Check => ({
  at,
  level: attempt.exam.level,
  scores: Object.fromEntries(
    examResult(attempt).sections.map(({ section, percent }) => [sectionSkills[section], percent]),
  ),
});

export type Score = { level: Level; percent: number };

/** On one scale for all levels, so that moving up a level never looks like
 * getting worse. */
export const points = ({ level, percent }: Score) => levels.indexOf(level) * 100 + percent;
export const maxPoints = levels.length * 100;

/** The first and the latest score of each skill. `checks` are oldest first. */
export function improvement(checks: Check[]) {
  return planSkills.flatMap((skill) => {
    const scores = checks.flatMap(({ level, scores }): Score[] =>
      scores[skill] === undefined ? [] : [{ level, percent: scores[skill] }],
    );
    return scores.length === 0
      ? []
      : [{ skill, first: scores[0], latest: scores[scores.length - 1], times: scores.length }];
  });
}

type Known = { checks: Check[]; answers: Answer[]; level: Level };

/** The skills to work on, the weakest first: by the last test and the practice
 * since, where there was enough of it. */
export function weakestFirst(
  skills: readonly Skill[],
  { checks, answers, level }: Known,
  now: number,
): Skill[] {
  const tested = new Map(
    improvement(checks).map(({ skill, latest }) => [
      skill as Skill,
      Math.min(100, Math.max(0, points(latest) - points({ level, percent: 0 }))),
    ]),
  );
  const practised = firstTryScore(
    answers.map((a) => ({ ...a, skill: skillOf(a) })),
    now - twoWeeks,
    Infinity,
  ).bySkill;
  const percent = (skill: Skill) => {
    const score = practised.get(skill);
    // A text without a single mistake is rare, so writing has no such share.
    const counts = score && score.total >= enoughAnswers && skill !== "writing";
    const known = [tested.get(skill), counts ? (score.right / score.total) * 100 : undefined];
    const numbers = known.filter((n) => n !== undefined);
    return numbers.length ? mean(numbers) : unknownPercent;
  };
  return [...skills].sort((a, b) => percent(a) - percent(b));
}

const checksToRead = 6;

/** The tests, for the tutor to read. */
export function checksRecord(checks: Check[], now: number): string {
  if (checks.length === 0) return "";
  const ago = (at: number) => Math.round((dayOf(now) - dayOf(at)) / (24 * 60 * 60_000));
  // The first one shows how far they have come.
  const read = checks.filter((_, i) => i === 0 || i >= checks.length - checksToRead);
  return [
    "Tests, oldest first:",
    ...read.map(({ at, level, scores }) => {
      const each = Object.entries(scores).map(([skill, percent]) => `${skill} ${percent}%`);
      return `- ${ago(at)} days ago, level ${level.toUpperCase()}: ${each.join(", ") || "not tested, said they are a beginner"}`;
    }),
  ].join("\n");
}

/** The level to learn at: where the questions got hard, or the one before if they
 * were far too hard. A conversation counts as much as they do. */
export function placedLevel({ level, scores }: Check, spoken?: Level): Level {
  const isTooHard = mean(Object.values(scores)) < tooHardPercent;
  const tested = isTooHard ? (levelBefore(level) ?? level) : level;
  if (!spoken) return tested;
  return levels[Math.round((levels.indexOf(tested) + levels.indexOf(spoken)) / 2)];
}

/** The level to change to after the latest test, if any. The first check has
 * already set the level, and so has one with a conversation, which is kept as two
 * of the same time. */
export function betterLevel(checks: Check[], level: Level): Level | undefined {
  const latest = checks.at(-1);
  const percents = Object.values(latest?.scores ?? {});
  if (checks.length < 2 || checks.at(-2)?.at === latest?.at) return undefined;
  if (latest?.level !== level || percents.length === 0) return undefined;
  const average = mean(percents);
  if (average >= tooEasyPercent) return levelAfter(level);
  if (average < tooHardPercent) return levelBefore(level);
  return undefined;
}
