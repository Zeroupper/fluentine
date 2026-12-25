import type { Answer } from "./answers";
import { addDays, dayOf } from "./days";
import { isAboutText, openSpans } from "./record";

export type Day = {
  day: number;
  /** Learned until the end of it. */
  words: number;
  newWords: number;
  /** Still to fix at the end of it. */
  mistakes: number;
};

const minDays = 7;
const maxDays = 30;

/** Day by day until today, from the first day something happened. */
export function history(learnedAt: number[], answers: Answer[], now: number): Day[] {
  const spans = openSpans(answers).filter((s) => !isAboutText(s.mistake));
  const today = dayOf(now);
  const first = dayOf(Math.min(now, ...learnedAt, ...spans.map((s) => s.from)));
  const start = Math.max(Math.min(first, addDays(today, 1 - minDays)), addDays(today, 1 - maxDays));

  const days: Day[] = [];
  for (let day = start; day <= today; day = addDays(day, 1)) {
    const end = addDays(day, 1);
    const learned = learnedAt.filter((t) => t < end);
    days.push({
      day,
      words: learned.length,
      newWords: learned.filter((t) => t >= day).length,
      mistakes: spans.filter((s) => s.from < end && s.to >= end).length,
    });
  }
  return days;
}

/** Round numbers from 0 up to at least `max`, for the side of a chart. */
export function ticks(max: number): number[] {
  const power = 10 ** Math.floor(Math.log10(Math.max(1, max)));
  const step = [0.2, 0.5, 1, 2, 5].map((n) => n * power).find((n) => n >= 1 && n * 4 >= max)!;
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
