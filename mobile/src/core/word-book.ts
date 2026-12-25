import type { Course, Word } from "../courses";
import { bare } from "./check-answer";

export type WordBook = ReturnType<typeof wordBook>;

/** The vocabulary of a course, by everything it is looked up by. */
export function wordBook(words: Word[], course: Course) {
  const byId = new Map(words.map((w) => [w.id, w]));
  const byTarget = new Map<string, Word>();
  const byKnown = new Map<string, string[]>();
  // The first to claim a text keeps it, and a word itself goes before a form.
  const claim = (text: string, w: Word) => {
    const key = text.toLowerCase();
    if (!byTarget.has(key)) byTarget.set(key, w);
  };
  for (const w of words) claim(w.target, w);
  for (const w of words) claim(bare(w.target, course.target), w);
  for (const w of words) w.forms?.forEach((form) => claim(form, w));
  for (const w of words) {
    for (const meaning of w.known) {
      const key = meaning.toLowerCase();
      byKnown.set(key, [...(byKnown.get(key) ?? []), w.target]);
    }
  }
  return {
    words,
    byId: (id: number) => byId.get(id),
    /** By any of its forms. */
    byTarget: (text: string) => byTarget.get(text.toLowerCase()),
    /** Whether it is in the deck, in either language. */
    knows: (text: string) => byTarget.has(text.toLowerCase()) || byKnown.has(text.toLowerCase()),
    /** Every word that translates what this one is asked by: "csak" is both
     * *just* and *only*. Its other meanings are not on screen. */
    synonyms: (w: Word) => [
      ...new Set([w.target, ...(byKnown.get(w.known[0].toLowerCase()) ?? [])]),
    ],
  };
}
