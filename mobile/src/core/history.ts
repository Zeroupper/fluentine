import type { Answer } from "./answers";
import { addDays, dayOf } from "./days";

export type Day = {
  day: number;
  /** Learned until the end of it. */
  words: number;
  newWords: number;
  /** Made on it, not counting repeats. */
  mistakes: number;
};

const minDays = 7;
const maxDays = 30;

/** Day by day until today, from the first day something happened. */
export function history(learnedAt: number[], answers: Answer[], now: number): Day[] {
  const count = (times: number[]) => {
    const perDay = new Map<number, number>();
    for (const t of times) perDay.set(dayOf(t), (perDay.get(dayOf(t)) ?? 0) + 1);
    return perDay;
  };
  const learned = count(learnedAt);
  const missed = count(answers.filter((a) => !a.right && a.firstTry).map((a) => a.at));
  const today = dayOf(now);
  const first = Math.min(...learned.keys(), ...missed.keys(), addDays(today, 1 - minDays));
  const start = Math.max(first, addDays(today, 1 - maxDays));

  let words = learnedAt.filter((t) => t < start).length;
  const days: Day[] = [];
  for (let day = start; day <= today; day = addDays(day, 1)) {
    const newWords = learned.get(day) ?? 0;
    words += newWords;
    days.push({ day, words, newWords, mistakes: missed.get(day) ?? 0 });
  }
  return days;
}
