import type { Level } from "../core/level";

/** Per level: what the AI may test, and what it looks at when marking. */
export type Teaching = Record<"syllabus" | "rubric", Record<Level, string>>;

/** What to be relaxed about in a typed or spoken answer. */
export type AnswerRules = {
  /** Applied to both the answer and the solution, in lower case. */
  simplify: (text: string) => string;
  /** What stands in front of a word, like "en" and "et". It may be left out,
   * but a wrong one is a slip. */
  article?: RegExp;
  /** Another form that is just as right. Both are simplified; `solution` is as
   * the deck writes it. */
  alsoRight?: (answer: string, simplified: string, solution: string) => boolean;
};

/** How numbers are said. */
export type NumberWords = {
  cardinal: (n: number) => string;
  ordinal: (n: number) => string;
  /** Other words that sound like a number or are a form of it. */
  alsoHeardAs: Record<number, string[]>;
  /** What follows a full hour, as in "seven o'clock". */
  hour?: string;
};

export type Language = {
  /** In English, for the AI and as the key of its menu translation. */
  name: string;
  /** For speech, e.g. "da-DK". */
  locale: string;
  answers: AnswerRules;
  numbers: NumberWords;
  /** Regular endings a word may take in a sentence, if the deck does not list
   * its forms. */
  endings?: string;
  /** The menus, by their English text. A missing text stays English. */
  menus?: Record<string, string>;
  /** Needed for a language that is learnt, not only explained in. */
  teaching?: Teaching;
};
