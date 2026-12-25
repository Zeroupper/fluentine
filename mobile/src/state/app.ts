import type { SQLiteDatabase } from "expo-sqlite";
import { PixelRatio } from "react-native";
import { create } from "zustand";
import { topics, type Answer } from "../core/answers";
import { levels, type Level } from "../core/level";
import { computeStats, type Stats } from "../core/stats";
import { wordBook, type WordBook } from "../core/word-book";
import { courses, setCurrentCourse, type Course, type GrammarLesson } from "../courses";
import { recentAnswers, saveAnswer, saveFixed } from "../data/answers";
import { deleteApiKey, loadApiKey, saveApiKey } from "../data/api-key";
import { database, restore } from "../data/database";
import { correctAnswers, reviewStates, reviewTimes } from "../data/reviews";
import {
  appSetting,
  courseSetting,
  exerciseTimes,
  finishedLessons,
  setAppSetting,
  setCourseSetting,
} from "../data/settings";

export const textScales = { min: 0.9, max: 1.8 };
const defaultTextScale = 1.3;

type App = {
  course: Course;
  db: SQLiteDatabase;
  book: WordBook;
  grammar: GrammarLesson[];
  /** Recent ones, oldest first. */
  answers: Answer[];
  stats: Stats;
  finishedLessons: ReadonlySet<string>;
  level: Level;
  hasKey: boolean;
  textScale: number;
  /** Changes when everything on screen has to be built again. */
  opened: number;
};

function progress(db: SQLiteDatabase, book: WordBook) {
  return {
    finishedLessons: finishedLessons(db),
    stats: computeStats(
      {
        words: book.words,
        states: reviewStates(db),
        correct: correctAnswers(db),
        reviewTimes: reviewTimes(db),
        exerciseTimes: exerciseTimes(db),
      },
      Date.now(),
    ),
  };
}

function load(course: Course) {
  setCurrentCourse(course);
  const db = database(course);
  const { vocabulary, grammar } = course.content();
  const book = wordBook(vocabulary, course);
  return {
    course,
    db,
    book,
    grammar,
    answers: recentAnswers(db, book),
    level: levels.find((l) => l === courseSetting(db, "level")) ?? "a1",
    ...progress(db, book),
  };
}

const savedTextScale = () =>
  Number(appSetting("text_scale")) || Math.max(defaultTextScale, PixelRatio.getFontScale());

export const useApp = create<App>()(() => ({
  ...load(courses.find((c) => c.id === appSetting("course")) ?? courses[0]),
  textScale: savedTextScale(),
  hasKey: loadApiKey() !== "",
  opened: 0,
}));

export function switchCourse(course: Course) {
  setAppSetting("course", course.id);
  useApp.setState((s) => ({ ...load(course), textScale: savedTextScale(), opened: s.opened + 1 }));
}

/** Throws if the file is not a backup. */
export function restoreProgress(course: Course, file: Uint8Array) {
  restore(course, file);
  switchCourse(course);
}

export const refreshProgress = () => useApp.setState((s) => progress(s.db, s.book));

/** Keeps an answer, for the lessons and the weekly score. */
export function logAnswer(a: Omit<Answer, "at" | "item" | "note"> & Partial<Answer>) {
  const answer: Answer = { item: "", note: "", at: Date.now(), ...a };
  saveAnswer(useApp.getState().db, answer);
  useApp.setState((s) => ({ answers: [...s.answers, answer] }));
}

/** Marks mistakes as learned from. Words are left out: they have their own
 * schedule, and have to be remembered one by one. */
export function fixMistakes(which: (a: Answer) => boolean) {
  const { db, answers } = useApp.getState();
  const fixedAt = Date.now();
  const fixed = new Set(
    answers.filter((a) => !a.right && !a.fixedAt && !a.topic.startsWith(topics.word) && which(a)),
  );
  db.withTransactionSync(() => fixed.forEach((a) => saveFixed(db, a, fixedAt)));
  useApp.setState({ answers: answers.map((a) => (fixed.has(a) ? { ...a, fixedAt } : a)) });
}

export function setLevel(level: Level) {
  setCourseSetting(useApp.getState().db, "level", level);
  useApp.setState({ level });
}

export function setTextScale(textScale: number) {
  setAppSetting("text_scale", textScale.toFixed(2));
  useApp.setState({ textScale });
}

export function setApiKey(key: string) {
  saveApiKey(key);
  useApp.setState({ hasKey: true });
}

export async function removeApiKey() {
  await deleteApiKey();
  useApp.setState({ hasKey: false });
}
