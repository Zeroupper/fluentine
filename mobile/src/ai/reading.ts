import type { Level } from "../core/level";
import { tr } from "../languages/tr";
import { AiError, chat, integer, list, object, text } from "./chat";
import { names, teacher } from "./names";

export type Question = { question: string; options: string[]; correct_index: number };

/** A text with questions about it, to read or to listen to. */
export type ReadingExercise = {
  title: string;
  text: string;
  questions: Question[];
  glossary: { target: string; known: string }[];
};

const words: Record<Level, string> = { a1: "60-90", a2: "100-140", b1: "150-200" };

export async function readingExercise(topic: string, level: Level): Promise<ReadingExercise> {
  const { target, known } = names();
  const exercise = await chat<ReadingExercise>({
    name: "reading",
    system: `${teacher()} Write a reading exercise. You MUST write everything in ${target} except where noted.
- "title": a short ${target} title.
- "text": the reading passage, written entirely in ${target}, at CEFR ${level.toUpperCase()} level, ${words[level]} words long. NEVER write the text in ${known}.
- "questions": exactly 3 comprehension questions in ${target}, each with 3 ${target} options.
- "glossary": the 8-12 hardest ${target} words from the text; "target" is the word as it stands in the text, "known" is its ${known} translation.
Return JSON only.`,
    user: `Topic: ${topic}\nLevel: ${level}`,
    schema: object({
      title: text,
      text,
      questions: list(object({ question: text, options: list(text), correct_index: integer })),
      glossary: list(object({ target: text, known: text })),
    }),
    maxTokens: 4096,
  });
  const questions = exercise.questions.filter((q) => q.question && q.options[q.correct_index]);
  if (!exercise.text || questions.length === 0) {
    throw new AiError(tr("The text came back incomplete. Try again."));
  }
  return { ...exercise, questions };
}
