import type { ExamAttempt } from "../core/exam";
import type { Level } from "../core/level";
import { parseTime, savedExams } from "../data/settings";
import { useApp } from "./app";

export type PastExam = ExamAttempt & { at: number };

/** Newest first. Old papers have the level as "A1", and local times. */
export const pastExams = (): PastExam[] =>
  savedExams(useApp.getState().db)
    .map((paper) => JSON.parse(paper) as ExamAttempt)
    .map((a) => ({
      ...a,
      exam: { ...a.exam, level: a.exam.level.toLowerCase() as Level },
      at: parseTime(a.taken_at) ?? 0,
    }))
    .sort((a, b) => b.at - a.at);

export type ExamChoice = { level: Level; isWeekly?: boolean };

let started: ExamChoice | undefined;

/** Kept here, not in the link to the exam: writing one costs money, so only
 * the start button may ask for it. */
export const startedExam = {
  get: () => started,
  set: (choice?: ExamChoice) => {
    started = choice;
  },
};
