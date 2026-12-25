import { sections, type Exam, type ExamPart, type ExamQuestion, type Mark } from "../core/exam";
import type { Level } from "../core/level";
import { tr } from "../languages/tr";
import { checkQuestions } from "./check-questions";
import { AiError, chat, integer, list, object, oneOf, text } from "./chat";
import { examPrompt, markingPrompt, weeklyPrompt } from "./exam-prompts";

// About sixty questions, or as many explanations, in a single answer.
const wholePaper = { maxTokens: 16384, timeoutMs: 180_000 };

/** What the test at the end of a week is made for. */
export type Weekly = { record: string; canSpeak: boolean };

export async function writeExam(level: Level, weekly?: Weekly): Promise<Exam> {
  const { parts } = await chat<Exam>({
    ...wholePaper,
    name: "exam",
    system: weekly ? weeklyPrompt(level, weekly.canSpeak) : examPrompt(level),
    user: weekly?.record ?? `Write the complete ${level.toUpperCase()} exam now.`,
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
  const written = (await Promise.all(parts.map(fair))).filter((p) => p.questions.length > 0);
  if (written.length === 0) throw new AiError(tr("The exam came back empty. Try again."));
  // Numbered here: the AI sometimes uses an id twice.
  let id = 0;
  return {
    level,
    ...(weekly && { isWeekly: true }),
    parts: written.map((part) => ({
      ...part,
      questions: part.questions.map((q) => ({ ...q, id: String(++id) })),
    })),
  };
}

/** Without the questions that have no single right answer. */
async function fair(part: ExamPart): Promise<ExamPart> {
  if (part.section === "writing" || part.section === "speaking") return part;
  const asked = part.questions.map((q) => ({ ...q, question: q.prompt }));
  const checked = await checkQuestions(asked, part.passage);
  return {
    ...part,
    questions: checked.map(({ id, prompt, options, correct_index }) => ({
      id,
      prompt,
      options,
      correct_index,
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
  const markOf = new Map(marks.map((m) => [m.id, m]));
  const questions = exam.parts.flatMap((p) => p.questions);
  return {
    marks: questions.flatMap((q) => finalMark(q, answers[q.id], markOf.get(q.id)) ?? []),
    feedback: overall_feedback,
  };
}

/** What was chosen is right or wrong, whatever the AI makes of it. */
function finalMark({ id, options, correct_index }: ExamQuestion, answer: string, mark?: Mark) {
  if (options.length === 0) return mark;
  const expected = options[correct_index];
  const right = answer === expected;
  return { id, expected, score: right ? 100 : 0, explanation: (!right && mark?.explanation) || "" };
}
