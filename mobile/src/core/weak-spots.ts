import { topics, type Answer, type Skill } from "./answers";
import { dayOf } from "./days";

/** Something the learner still gets wrong. */
export type WeakSpot = {
  topic: string;
  /** Wrong answers since it was last right, newest first. */
  misses: Answer[];
  /** On how many days it went wrong. */
  badDays: number;
  /** The last day it was right before it went wrong again. */
  knownOn: number | null;
};

const week = 7 * 24 * 60 * 60_000;

/** Open problems, the most persistent first. One is closed by getting it right
 * first time, and comes back stronger if it goes wrong again after that.
 * `answers` are oldest first. */
export function findWeakSpots(answers: Answer[], now: number): WeakSpot[] {
  const byTopic = new Map<string, Answer[]>();
  for (const a of answers) {
    if (!Object.values(topics).some((prefix) => a.topic.startsWith(prefix))) continue;
    const history = byTopic.get(a.topic);
    if (history) history.push(a);
    else byTopic.set(a.topic, [a]);
  }
  const weight = (s: WeakSpot) => s.badDays + (s.knownOn === null ? 0 : 1);
  return [...byTopic]
    .map(([topic, history]) => weakSpot(topic, history, now - week))
    .filter((s) => s !== null)
    .sort((a, b) => weight(b) - weight(a) || b.misses[0].at - a.misses[0].at);
}

function weakSpot(topic: string, history: Answer[], weekAgo: number): WeakSpot | null {
  const open = new Map<string, Answer[]>();
  const good = new Set<number>();
  const bad = new Set<number>();
  for (const a of history) {
    if (!a.right) {
      if (!a.fixedAt) open.set(a.item, [...(open.get(a.item) ?? []), a]);
    } else if (a.firstTry) open.delete(a.item);
    // A lesson shows the answers first, so it proves nothing about knowing.
    if (a.firstTry && a.skill !== "lesson") (a.right ? good : bad).add(dayOf(a.at));
  }
  const misses = [...open.values()].flat().sort((a, b) => b.at - a.at);
  if (misses.length === 0) return null;

  const lastMiss = dayOf(misses[0].at);
  const known = [...good].filter((d) => !bad.has(d) && d < lastMiss);
  const knownOn = known.length ? Math.max(...known) : null;
  const oldOneOff = knownOn === null && bad.size < 2 && misses[0].at < weekAgo;
  return oldOneOff ? null : { topic, misses, badDays: bad.size, knownOn };
}

/** Mistakes in the learner's own sentences and exams. They never repeat word
 * for word, so it takes the AI to see what they have in common. */
export const sentenceMistakes = (answers: Answer[], since: number): Answer[] =>
  answers.filter(
    (a) =>
      !a.right &&
      !a.fixedAt &&
      a.given !== "" &&
      a.at > since &&
      (a.skill === "writing" || a.skill === "exam" || a.topic === "talk") &&
      // Without the text they ask about, these say nothing.
      a.topic !== "exam:reading" &&
      a.topic !== "exam:listening",
  );

type Score = { right: number; total: number };

/** First tries in a period, in total and by skill. */
export function firstTryScore(answers: Answer[], from: number, to: number) {
  const bySkill = new Map<Skill, Score>();
  const all: Score = { right: 0, total: 0 };
  for (const a of answers) {
    if (!a.firstTry || a.at < from || a.at >= to) continue;
    const skill = bySkill.get(a.skill) ?? { right: 0, total: 0 };
    bySkill.set(a.skill, skill);
    for (const score of [skill, all]) {
      score.total++;
      if (a.right) score.right++;
    }
  }
  return { ...all, bySkill };
}
