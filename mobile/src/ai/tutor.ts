import type { Task } from "../core/task";
import { tr } from "../languages/tr";
import { AiError, chat, integer, list, object, text } from "./chat";
import { names, teacher } from "./names";

/** A lesson written for this learner. */
export type TutorLesson = {
  /** What the tutor noticed, said to the learner. */
  message: string;
  title: string;
  about: string;
  /** The numbers of the mistakes it is about. */
  mistakes: number[];
  tasks: Task[];
};

const minTasks = 4;

type Raw = {
  message: string;
  title: string;
  about: string;
  mistakes: number[];
  questions: { question: string; options: string[]; correct_index: number; explanation: string }[];
  sentences: { sentence: string; meaning: string }[];
};

export async function tutorLesson(record: string): Promise<TutorLesson> {
  const { target, known } = names();
  const raw = await chat<Raw>({
    name: "tutor_lesson",
    system: `${teacher()} You are this student's personal tutor. You get their record. Decide on the ONE thing that will help them most now: the rule or habit behind their recent mistakes, not a single word. Do not repeat a lesson they already scored well on; return to one they scored badly on, from a new angle. If the record names a mistake the student was just shown, teach what is behind that one. With too little record to tell, teach the most useful next thing at their level.
- "message": 1-2 warm sentences in ${known} to the student saying what you noticed, quoting their own mistake if there is one. Never invent a mistake.
- "title": the subject in 2-5 ${known} words.
- "about": 2-4 short sentences in simple ${known}: the rule, with one ${target} example.
- "mistakes": the numbers of the open mistakes that this rule explains; empty if none.
- "questions": 4 questions on exactly this, easiest first. "question": a ${target} sentence with one gap written as ___. "options": 3 ${target} ways to fill it, exactly one correct; the wrong ones are mistakes this student would make. "explanation": why, in one short ${known} sentence. Vary the position of the correct option.
- "sentences": 3 short ${target} sentences that use the same rule, with words the student got wrong where they fit. "meaning": the ${known} translation.
Never go above the student's level. Return JSON only.`,
    user: record,
    schema: object({
      message: text,
      title: text,
      about: text,
      mistakes: list(integer),
      questions: list(
        object({ question: text, options: list(text), correct_index: integer, explanation: text }),
      ),
      sentences: list(object({ sentence: text, meaning: text })),
    }),
    maxTokens: 3072,
    timeoutMs: 40_000,
  });
  const tasks: Task[] = [
    ...raw.questions
      .filter((q) => q.options[q.correct_index])
      .map((q): Task => ({
        kind: "choice",
        topic: `tutor:${raw.title}`,
        item: q.question,
        question: q.question,
        options: q.options,
        correctIndex: q.correct_index,
        explanation: q.explanation,
      })),
    ...raw.sentences
      .filter((s) => s.sentence.trim() && s.meaning.trim())
      .map((s): Task => ({
        kind: "build",
        topic: `tutor:${raw.title}`,
        item: s.sentence,
        sentence: s.sentence,
        meaning: s.meaning,
      })),
  ];
  // A lesson of one or two would say too little about what was learned.
  if (tasks.length < minTasks) throw new AiError(tr("Could not make this part, try again."));
  const { message, title, about, mistakes } = raw;
  return { message, title, about, mistakes, tasks };
}
