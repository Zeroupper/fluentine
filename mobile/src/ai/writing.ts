import type { Level } from "../core/level";
import { boolean, chat, integer, list, object, text } from "./chat";
import { names, teacher } from "./names";

type Task = { topic: string; level: Level };

/** One short question to answer in a few sentences. */
export async function writingPrompt({ topic, level }: Task): Promise<string> {
  const { target } = names();
  const { prompt } = await chat<{ prompt: string }>({
    name: "writing_prompt",
    system: `${teacher()} Write ONE short, clear writing prompt in ${target} at CEFR ${level.toUpperCase()} level about the given topic. The student will answer it in ${target} with a few sentences or a short paragraph. Return JSON only: {"prompt": "..."}.`,
    user: `Topic: ${topic}\nLevel: ${level}`,
    schema: object({ prompt: text }),
    maxTokens: 512,
  });
  return prompt;
}

export type Evaluation = {
  /** 0-100. */
  score: number;
  is_correct: boolean;
  corrected: string;
  errors: { original: string; corrected: string; explanation: string }[];
  explanation: string;
};

export function evaluateWriting(
  { topic, level }: Task,
  question: string,
  answer: string,
): Promise<Evaluation> {
  const { target, known, teaching } = names();
  return chat<Evaluation>({
    name: "evaluation",
    system: `${teacher()} Evaluate the student's ${target} writing at CEFR ${level.toUpperCase()} level, answering this question: "${question}". Score from 0 to 100 based on grammar, vocabulary, and how well it answers the question.

${teaching.rubric[level]}

Grade against the expectations for THIS level only: do not penalise a student for not using grammar above their level, but do flag errors in structures they should know at this level. List each concrete error with its correction. Write ALL explanations in ${known}, simply and encouragingly. Return JSON only.`,
    user: `Topic: ${topic}\nLevel: ${level}\nQuestion: ${question}\nStudent answer: "${answer}"`,
    schema: object({
      score: integer,
      is_correct: boolean,
      corrected: text,
      errors: list(object({ original: text, corrected: text, explanation: text })),
      explanation: text,
    }),
    maxTokens: 2048,
  });
}
