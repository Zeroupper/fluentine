import { levels, type Level } from "./level";

/** In the order they are sat. */
export const sections = [
  "speaking",
  "grammar",
  "vocabulary",
  "reading",
  "listening",
  "writing",
] as const;
export type Section = (typeof sections)[number];

/** No single section may fall below this. */
export const minimumPercent = 50;
/** The average across sections must reach this. */
export const passAveragePercent = 70;

/** Without options it is answered in the learner's own words. */
export type ExamQuestion = { id: string; prompt: string; options: string[]; correct_index: number };

export type ExamPart = {
  section: Section;
  instructions: string;
  passage_title: string;
  /** What is read, or read aloud for listening. */
  passage: string;
  questions: ExamQuestion[];
};

export type Exam = {
  level: Level;
  parts: ExamPart[];
  /** The short one that ends the week. It does not complete a level. */
  isWeekly?: boolean;
};

export type Mark = {
  id: string;
  /** 0-100. */
  score: number;
  /** Why it is wrong; empty when it is not. */
  explanation: string;
  /** The model answer. */
  expected: string;
};

/** A marked exam, stored like this. The percentages are worked out again, so a
 * change to the rules applies to old papers too. */
export type ExamAttempt = {
  taken_at: string;
  exam: Exam;
  /** By question id. */
  answers: Record<string, string>;
  marks: Mark[];
  feedback: string;
};

export function examResult({ exam, marks }: ExamAttempt) {
  const scoreOf = new Map(marks.map((m) => [m.id, Math.min(100, Math.max(0, m.score))]));
  const percents = sections
    .map((section) => ({
      section,
      // Reading and listening are sat on two texts, but count as one skill. A
      // question the AI did not mark counts as zero.
      scores: exam.parts
        .filter((p) => p.section === section)
        .flatMap((p) => p.questions.map((q) => scoreOf.get(q.id) ?? 0)),
    }))
    .filter((s) => s.scores.length > 0)
    .map(({ section, scores }) => ({ section, percent: Math.round(mean(scores)) }));
  const average = percents.length ? Math.round(mean(percents.map((p) => p.percent))) : 0;
  const failed = percents.filter((p) => p.percent < minimumPercent).map((p) => p.section);
  return {
    sections: percents,
    average,
    failed,
    passed: percents.length > 0 && failed.length === 0 && average >= passAveragePercent,
  };
}

const mean = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

export const passedLevels = (attempts: ExamAttempt[]): Level[] =>
  levels.filter((level) =>
    attempts.some((a) => !a.exam.isWeekly && a.exam.level === level && examResult(a).passed),
  );

export const isRight = (mark: Mark) => mark.score >= 100;
