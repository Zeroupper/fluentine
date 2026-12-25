import { sections, type Exam, type Mark } from "../core/exam";
import type { Level } from "../core/level";
import { tr } from "../languages/tr";
import { AiError, chat, integer, list, object, oneOf, text } from "./chat";
import { examPrompt, markingPrompt } from "./exam-prompts";

// About sixty questions, or as many explanations, in a single answer.
const wholePaper = { maxTokens: 16384, timeoutMs: 180_000 };

export async function writeExam(level: Level): Promise<Exam> {
  const { parts } = await chat<Exam>({
    ...wholePaper,
    name: "exam",
    system: examPrompt(level),
    user: `Write the complete ${level.toUpperCase()} exam now.`,
    schema: object({
      level: text,
      parts: list(
        object({
          section: oneOf(sections),
          instructions: text,
          passage_title: text,
          passage: text,
          questions: list(
            object({ id: text, prompt: text, options: list(text), correct_index: integer }),
          ),
        }),
      ),
    }),
  });
  const written = parts.filter((p) => p.questions.length > 0);
  if (written.length === 0) throw new AiError(tr("The exam came back empty. Try again."));
  // Numbered here: the AI sometimes uses an id twice.
  let id = 0;
  return {
    level,
    parts: written.map((part) => ({
      ...part,
      questions: part.questions.map((q) => ({ ...q, id: String(++id) })),
    })),
  };
}

/** `answers` are by question id: the chosen option, or the learner's own
 * text. */
export async function markExam(exam: Exam, answers: Record<string, string>) {
  const { marks, overall_feedback } = await chat<{ marks: Mark[]; overall_feedback: string }>({
    ...wholePaper,
    name: "exam_marks",
    system: markingPrompt(exam.level),
    user: exam.parts
      .flatMap((part) => [
        `## SECTION: ${part.section}`,
        ...(part.passage ? ["Passage the student worked from:", part.passage] : []),
        ...part.questions.flatMap((q) => [
          "---",
          `id: ${q.id}`,
          `question: ${q.prompt}`,
          ...(q.options.length
            ? [
                `options: ${q.options.join(" | ")}`,
                `correct answer: ${q.options[q.correct_index] ?? "(unknown)"}`,
              ]
            : []),
          // Said, not left out, or the marker skips the question.
          `student answer: ${answers[q.id]?.trim() || "(no answer)"}`,
        ]),
        "",
      ])
      .join("\n"),
    schema: object({
      marks: list(object({ id: text, score: integer, explanation: text, expected: text })),
      overall_feedback: text,
    }),
  });
  return { marks, feedback: overall_feedback };
}
