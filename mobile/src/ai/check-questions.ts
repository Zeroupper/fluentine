import type { ChoiceTask } from "../core/task";
import { boolean, chat, integer, list, object, text } from "./chat";
import { names, teacher } from "./names";

export type Choices = { question: string; options: string[]; correct_index: number };

type Judged = { why: string; correct: boolean }[];

export const gap = "___";
/** More at once and the checker gets careless. */
const atOnce = 6;

/** What makes a gap question fair, for the prompts that ask for them. */
export const gapRules = `Read the whole sentence with each option in the gap: exactly one may be correct. A wrong option must break the grammar or make no sense, not just be less likely; add words to the sentence until only one fits. Never repeat in an option a word that already stands beside the gap (not "the ${gap}" with "the same").`;

export const choices = object({ question: text, options: list(text), correct_index: integer });

/** The first `count` fair ones, to practise. Ask the AI for a few more. */
export async function choiceTasks(questions: Choices[], topic: string, count: number) {
  return (await checkQuestions(questions)).slice(0, count).map(
    (q): ChoiceTask => ({
      kind: "choice",
      topic,
      item: q.question,
      question: q.question,
      options: q.options,
      correctIndex: q.correct_index,
      explanation: q.why[q.correct_index],
      why: q.why,
    }),
  );
}

/** Every option as the learner would read it. */
export const filled = ({ question, options }: Pick<Choices, "question" | "options">) =>
  options.map((o) => (question.includes(gap) ? question.replaceAll(gap, o) : o));

/** Has the AI judge every option again, without telling it which one is meant
 * to be right. Keeps the questions where that one alone is, with why each
 * option is right or wrong. `passage` is what they are about. */
export async function checkQuestions<T extends Choices>(
  questions: T[],
  passage?: string,
): Promise<(T & { why: string[] })[]> {
  const batches = Array.from({ length: Math.ceil(questions.length / atOnce) }, (_, i) =>
    questions.slice(i * atOnce, (i + 1) * atOnce),
  );
  const judged = (await Promise.all(batches.map((b) => judge(b, passage)))).flat();
  return questions.flatMap((q, i) =>
    q.options[q.correct_index] !== undefined &&
    judged[i]?.length === q.options.length &&
    judged[i].every(({ correct }, option) => correct === (option === q.correct_index))
      ? [{ ...q, why: judged[i].map((j) => j.why) }]
      : [],
  );
}

async function judge(questions: Choices[], passage?: string): Promise<Judged[]> {
  const { target, known } = names();
  const { questions: judged } = await chat<{ questions: { options: Judged }[] }>({
    name: "checked_questions",
    system: `${teacher()} You check multiple-choice questions before students see them. For each question, judge EVERY option on its own, in the given order. More than one may be correct, or none.
- "why": one short, simple ${known} sentence to the student: why this option is right, or what exactly is wrong with it. Quote ${target} words as they are.
- "correct": true if a careful native speaker would accept it as an answer. For a question with a gap you get the whole sentence with the option filled in: true if that sentence is grammatical and makes sense, even if another option sounds better; false if a word is doubled or missing.
Return JSON only, one entry per question and per option.`,
    user: [
      ...(passage ? [`The questions are about this text:\n${passage}`] : []),
      ...questions.map((q, i) =>
        [`Question ${i + 1}: ${q.question}`, ...filled(q).map((o, j) => `  ${j + 1}) ${o}`)].join(
          "\n",
        ),
      ),
    ].join("\n\n"),
    schema: object({
      questions: list(object({ options: list(object({ why: text, correct: boolean })) })),
    }),
    maxTokens: 4096,
    timeoutMs: 40_000,
  });
  // Without one for each, there is no telling which is about which.
  return judged.length === questions.length ? judged.map((q) => q.options) : [];
}
