import type { GrammarLesson } from "../courses";
import { topics, type Skill } from "./answers";
import type { Prompt } from "./prompt";
import type { Card } from "./session";
import { shuffle } from "./shuffle";

/** What a wrong answer is logged under, and the card the first answer counts
 * for. */
type Logged = {
  topic: string;
  item: string;
  card?: Card;
  /** Where a round mixes several. */
  skill?: Skill;
};

export type ChoiceTask = Logged & {
  kind: "choice";
  /** The text it is about. */
  passage?: string;
  /** Says what to do, where the question doesn't. */
  instruction?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** What is right or wrong about each option, where that is known. */
  why?: string[];
};

/** Typed or spoken. */
export type WordTask = Logged & { kind: "word"; prompt: Prompt };

/** Put together from its words, from `meaning` or, without one, by ear. */
export type BuildTask = Logged & { kind: "build"; sentence: string; meaning: string };

/** Written down by ear. */
export type WriteDownTask = Logged & { kind: "writeDown"; sentence: string };

/** Read out loud. */
export type SayTask = Logged & { kind: "say"; sentence: string };

/** One question of a practice round. */
export type Task = ChoiceTask | WordTask | BuildTask | WriteDownTask | SayTask;

/** The words of a sentence without their punctuation. */
export const sentenceTiles = (sentence: string): string[] =>
  sentence
    .split(/\s+/)
    .map((t) => t.replace(/[.,!?;:"]/g, ""))
    .filter(Boolean);

/** Where a built sentence differs from the right one: the places of the words in
 * `built` that don't belong there, and of those in `answer` that it lacks
 * there. The longest run of words in the right order counts as right. */
export function differences(built: string[], answer: string[]) {
  const same = (i: number, j: number) => built[i].toLowerCase() === answer[j].toLowerCase();
  // How many words the ends from i and from j have in common.
  const common = Array.from({ length: built.length + 1 }, () =>
    new Array<number>(answer.length + 1).fill(0),
  );
  for (let i = built.length - 1; i >= 0; i--) {
    for (let j = answer.length - 1; j >= 0; j--) {
      common[i][j] = same(i, j)
        ? common[i + 1][j + 1] + 1
        : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const extra = new Set(built.keys());
  const missed = new Set(answer.keys());
  for (let i = 0, j = 0; i < built.length && j < answer.length;) {
    if (same(i, j)) {
      extra.delete(i++);
      missed.delete(j++);
    } else if (common[i + 1][j] >= common[i][j + 1]) i++;
    else j++;
  }
  return { extra, missed };
}

type Items = ReadonlySet<string>;

/** `count` questions of a lesson: the failed ones first, then new ones, and
 * those already known only when nothing else is left. */
export function grammarTasks(
  lesson: GrammarLesson,
  { failed, known, count }: { failed: Items; known: Items; count: number },
): ChoiceTask[] {
  const rank = (item: string) => (failed.has(item) ? 0 : known.has(item) ? 2 : 1);
  return shuffle(
    lesson.exercises.map((e, i): ChoiceTask => ({
      kind: "choice",
      topic: topics.grammar + lesson.id,
      item: String(i),
      question: e.prompt,
      options: e.options,
      correctIndex: e.correct_index,
      explanation: e.explanation,
    })),
  )
    .sort((a, b) => rank(a.item) - rank(b.item))
    .slice(0, count);
}
