export type Skill =
  | "words"
  | "grammar"
  | "speaking"
  | "rolePlay"
  | "writing"
  | "reading"
  | "listening"
  | "exam"
  | "lesson";

/** One answer the learner gave, right or wrong. */
export type Answer = {
  skill: Skill;
  /** What it practises. The same topic going wrong again is a returning
   * problem. */
  topic: string;
  /** The exact task, where a topic has several. */
  item: string;
  question: string;
  /** Empty = did not know. */
  given: string;
  correct: string;
  /** Why. */
  note: string;
  right: boolean;
  /** False for a repeat, with the answer still fresh from the screen. */
  firstTry: boolean;
  at: number;
};

export const topics = { word: "word:", grammar: "grammar:", sentence: "say:" } as const;
