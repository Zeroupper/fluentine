export type Direction = "toKnown" | "toTarget";

/** Stored codes, from when English for Hungarians was the only course. */
export const directionCode: Record<Direction, string> = { toKnown: "en_hu", toTarget: "hu_en" };
export const directionOf = (code: string): Direction =>
  code === directionCode.toKnown ? "toKnown" : "toTarget";

export type ReviewState = {
  wordId: number;
  direction: Direction;
  repetitions: number;
  ease: number;
  intervalDays: number;
  /** In ms; null = never studied. */
  dueAt: number | null;
  lapses: number;
  lastReviewedAt: number | null;
};

/** Of a first attempt. */
export const quality = { correct: 5, accentOnly: 4, wrong: 1 } as const;

const minEase = 1.3;
const minute = 60_000;
const day = 24 * 60 * minute;

export const newState = (wordId: number, direction: Direction): ReviewState => ({
  wordId,
  direction,
  repetitions: 0,
  ease: 2.5,
  intervalDays: 0,
  dueAt: null,
  lapses: 0,
  lastReviewedAt: null,
});

/** SM-2. A miss starts over and comes back in ten minutes. */
export function applyReview(s: ReviewState, q: number, now: number): ReviewState {
  const ease = Math.max(minEase, s.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  if (q < 3) {
    return {
      ...s,
      repetitions: 0,
      lapses: s.lapses + 1,
      intervalDays: 0,
      ease,
      dueAt: now + 10 * minute,
      lastReviewedAt: now,
    };
  }
  const repetitions = s.repetitions + 1;
  const intervalDays =
    repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(s.intervalDays * ease);
  return {
    ...s,
    repetitions,
    intervalDays,
    ease,
    dueAt: now + intervalDays * day,
    lastReviewedAt: now,
  };
}
