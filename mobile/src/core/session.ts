import type { Word } from "../courses";
import { directionCode, type Direction, type ReviewState } from "./srs";

export type Card = { wordId: number; direction: Direction };

/** As in the topic of its answers. */
export const cardKey = (c: Card) => `${c.wordId}:${directionCode[c.direction]}`;

type SessionOptions = {
  /** Of the chosen levels, most frequent first. */
  words: Word[];
  directions: Direction[];
  /** Every stored state, due or not. */
  states: ReviewState[];
  size: number;
  now: number;
};

/** Due cards first, oldest first, then new ones, up to `size` in total. */
export function buildSession({ words, directions, states, size, now }: SessionOptions): Card[] {
  const ids = new Set(words.map((w) => w.id));
  const started = new Set(states.map(cardKey));
  const due = states
    .filter(
      (s) =>
        s.dueAt !== null && s.dueAt <= now && directions.includes(s.direction) && ids.has(s.wordId),
    )
    .sort((a, b) => a.dueAt! - b.dueAt!)
    .map(({ wordId, direction }) => ({ wordId, direction }));
  const fresh = words
    .flatMap((w) => directions.map((direction) => ({ wordId: w.id, direction })))
    .filter((c) => !started.has(cardKey(c)));
  const cards = [...due, ...fresh].slice(0, size);
  return directions.length > 1 ? interleave(cards, directions) : cards;
}

function interleave(cards: Card[], directions: Direction[]): Card[] {
  const groups = directions.map((d) => cards.filter((c) => c.direction === d));
  const longest = Math.max(...groups.map((g) => g.length));
  return Array.from({ length: longest }, (_, i) => groups.map((g) => g[i]))
    .flat()
    .filter(Boolean);
}
