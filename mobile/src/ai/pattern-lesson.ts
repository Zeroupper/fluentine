import type { Answer } from "../core/answers";
import type { ChoiceTask } from "../core/task";
import { tr } from "../languages/tr";
import { AiError, chat, integer, list, object, text } from "./chat";
import { names, teacher } from "./names";

/** The one weakness behind several mistakes. */
export type PatternLesson = {
  title: string;
  about: string;
  /** Indexes of the mistakes that show it. */
  examples: number[];
  tasks: ChoiceTask[];
};

type Raw = {
  title: string;
  about: string;
  examples: number[];
  tasks: { question: string; options: string[]; correct_index: number; explanation: string }[];
};

export async function patternLesson(mistakes: Answer[]): Promise<PatternLesson> {
  const { target, known } = names();
  const raw = await chat<Raw>({
    name: "pattern_lesson",
    system: `${teacher()} You get the student's numbered mistakes. Find the ONE weakness that explains the most of them (a ${target} rule or a habit from ${known}, not a single word) and write a short lesson about it.
- "title": the weakness in 2-5 ${known} words.
- "about": 2-4 short, encouraging sentences in simple ${known}: what goes wrong, and the rule that fixes it, with one ${target} example.
- "examples": the numbers of the 1-3 mistakes that show it best.
- "tasks": 6 questions that practise exactly this, no harder than the student's own sentences. "question": a ${target} sentence with one gap written as ___. "options": 3 ${target} ways to fill it, of which exactly one is correct; the wrong ones are the mistakes this student would make. "explanation": why, in one short ${known} sentence. Vary the position of the correct option.
Return JSON only.`,
    user: mistakes
      .map((m, i) => `${i}. Task: ${m.question}\n   Student: ${m.given}\n   Correct: ${m.correct}`)
      .join("\n"),
    schema: object({
      title: text,
      about: text,
      examples: list(integer),
      tasks: list(
        object({ question: text, options: list(text), correct_index: integer, explanation: text }),
      ),
    }),
    maxTokens: 3072,
  });
  const tasks = raw.tasks
    .filter((t) => t.options[t.correct_index])
    .map(
      (t): ChoiceTask => ({
        kind: "choice",
        topic: `pattern:${raw.title}`,
        item: "",
        question: t.question,
        options: t.options,
        correctIndex: t.correct_index,
        explanation: t.explanation,
      }),
    );
  if (tasks.length === 0) throw new AiError(tr("Could not make this part, try again."));
  return {
    title: raw.title,
    about: raw.about,
    examples: raw.examples.filter((i) => mistakes[i]),
    tasks,
  };
}
