import type { Answer, Skill } from "./answers";
import { dayOf } from "./days";
import { examResult, type ExamAttempt } from "./exam";
import { levels, type Level } from "./level";
import { sectionSkills, skillOf } from "./record";
import { levelAfter, levelBefore } from "./speaking";
import { writtenShare } from "./spoken";
import { firstTryScore } from "./weak-spots";

/** How well each skill went, in percent, when it was tested at one level. */
export type Check = { at: number; level: Level; scores: Partial<Record<Skill, number>>; isWeekly?: true };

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

/** A sentence written down by ear counts for the words that were heard. */
const credit = ({ skill, given, correct, right }: Answer) =>
  skill === "listening" ? writtenShare(given, correct) : Number(right);

/** How well each skill went in the questions of one level. */
export const scoresOf = (answers: Answer[]): Check["scores"] =>
  Object.fromEntries(
    [...new Set(answers.map((a) => a.skill))].map((skill) => [
      skill,
      Math.round(mean(answers.filter((a) => a.skill === skill).map(credit)) * 100),
    ]),
  );

export const average = ({ scores }: Pick<Check, "scores">) => mean(Object.values(scores));

/** Below this, the level itself is what a skill has to work on. */
const halfPercent = 50;

/** One test of several levels, the lowest first. Each skill is scored at the
 * level where it got hard for that skill, so they can end up at different ones,
 * and one that was far too hard does not wipe out what was right before. */
export function skillChecks(rounds: Check[]): Check[] {
  const reached = planSkills.flatMap((skill) => {
    const tested = rounds.filter(({ scores }) => scores[skill] !== undefined);
    if (tested.length === 0) return [];
    let i = 0;
    while (tested[i + 1]?.scores[skill] && tested[i].scores[skill]! >= halfPercent) i++;
    return [{ skill, round: tested[i] }];
  });
  return rounds.flatMap((round) => {
    const here = reached.filter((r) => r.round === round);
    const scores = Object.fromEntries(here.map(({ skill }) => [skill, round.scores[skill]]));
    return here.length > 0 ? [{ ...round, scores }] : [];
  });
}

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

/** The level that suits someone who scores this. */
export function fittingLevel({ level, percent }: Score): Level {
  if (percent >= tooEasyPercent) return levelAfter(level) ?? level;
  if (percent < tooHardPercent) return levelBefore(level) ?? level;
  return level;
}

/** The level to learn at: what each part of the test showed counts the same. */
export const placedLevel = (shown: Level[]): Level =>
  levels[Math.round(mean(shown.map((level) => levels.indexOf(level))))];

/** The level to change to after the latest test, if any. The first check has
 * already set the level, and so has one of several parts, which are kept with the
 * same time. */
export function betterLevel(checks: Check[], level: Level): Level | undefined {
  const latest = checks.at(-1);
  const percents = Object.values(latest?.scores ?? {});
  if (checks.length < 2 || checks.at(-2)?.at === latest?.at) return undefined;
  if (latest?.level !== level || percents.length === 0) return undefined;
  const better = fittingLevel({ level, percent: mean(percents) });
  return better === level ? undefined : better;
}
