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
  /** When a lesson about this mistake went well. */
  fixedAt?: number;
};

/** The same for a task asked at another time. Words, grammar and sentences can
 * be asked in another way; corrections of one text only differ in what is
 * correct. */
export const taskId = (a: Pick<Answer, "topic" | "item" | "question" | "correct">) =>
  Object.values(topics).some((prefix) => a.topic.startsWith(prefix))
    ? `${a.topic} ${a.item}`
    : JSON.stringify([a.topic, a.item, a.question, a.correct]);

/** Whether a round went well enough to call its subject learned. */
export const isLearned = (right: number, total: number) => total > 0 && right / total >= 0.8;

export const topics = { word: "word:", grammar: "grammar:", sentence: "say:" } as const;
