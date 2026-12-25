import type { GrammarLesson } from "../courses";
import { topics } from "./answers";
import type { Prompt } from "./prompt";
import { shuffle } from "./shuffle";

/** What a wrong answer is logged under. */
type Logged = { topic: string; item: string };

export type ChoiceTask = Logged & {
  kind: "choice";
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

/** Typed or spoken. */
export type WordTask = Logged & { kind: "word"; prompt: Prompt };

/** Put together from its words, from `meaning` or, without one, by ear. */
export type BuildTask = Logged & { kind: "build"; sentence: string; meaning: string };

/** One question of a practice round. */
export type Task = ChoiceTask | WordTask | BuildTask;

/** The words of a sentence without their punctuation. */
export const sentenceTiles = (sentence: string): string[] =>
  sentence
    .split(/\s+/)
    .map((t) => t.replace(/[.,!?;:"]/g, ""))
    .filter(Boolean);

type Items = ReadonlySet<string>;

/** `count` questions of a lesson: the failed ones first, then new ones, and
 * those already known only when nothing else is left. */
export function grammarTasks(
  lesson: GrammarLesson,
  { failed, known, count }: { failed: Items; known: Items; count: number },
): ChoiceTask[] {
  const rank = (item: string) => (failed.has(item) ? 0 : known.has(item) ? 2 : 1);
  return shuffle(
    lesson.exercises.map(
      (e, i): ChoiceTask => ({
        kind: "choice",
        topic: topics.grammar + lesson.id,
        item: String(i),
        question: e.prompt,
        options: e.options,
        correctIndex: e.correct_index,
        explanation: e.explanation,
      }),
    ),
  )
    .sort((a, b) => rank(a.item) - rank(b.item))
    .slice(0, count);
}
