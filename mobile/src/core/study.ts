import type { Grade } from "./check-answer";
import { cardKey, type Card } from "./session";

/** A round of cards. A missed one comes back until it is right, but only the
 * first try counts: a word just read off the screen proves nothing. */
export type Study = {
  /** The first is on screen. */
  queue: Card[];
  total: number;
  /** Null while the card waits for an answer. */
  grade: Grade | null;
  /** Whether the grade is the one that counts for the card. */
  firstTry: boolean;
  seen: ReadonlySet<string>;
  resolved: ReadonlySet<string>;
  /** Cards answered wrong, with every wrong answer. */
  missed: { card: Card; answers: string[] }[];
};

const cardsUntilRepeat = 2;

/** With `isPractice` nothing counts, as when the answers were just shown. */
export const startStudy = (queue: Card[], isPractice = false): Study => ({
  queue,
  total: new Set(queue.map(cardKey)).size,
  grade: null,
  firstTry: false,
  seen: new Set(isPractice ? queue.map(cardKey) : []),
  resolved: new Set(),
  missed: [],
});

export function answerCard(s: Study, input: string, grade: Grade): Study {
  const card = s.queue[0];
  const key = cardKey(card);
  const earlier = s.missed.find((m) => cardKey(m.card) === key);
  const miss = { card, answers: [...(earlier?.answers ?? []), input.trim()] };
  return {
    ...s,
    grade,
    firstTry: !s.seen.has(key),
    seen: new Set(s.seen).add(key),
    resolved: grade === "wrong" ? s.resolved : new Set(s.resolved).add(key),
    missed:
      grade !== "wrong"
        ? s.missed
        : earlier
          ? s.missed.map((m) => (m === earlier ? miss : m))
          : [...s.missed, miss],
  };
}

export function nextCard(s: Study): Study {
  const [card, ...rest] = s.queue;
  if (s.grade === "wrong") rest.splice(cardsUntilRepeat, 0, card);
  return { ...s, queue: rest, grade: null };
}
