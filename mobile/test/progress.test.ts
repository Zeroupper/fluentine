import { readFileSync } from "node:fs";
import type { Answer } from "../src/core/answers";
import { newState, type Direction } from "../src/core/srs";
import { computeStats } from "../src/core/stats";
import { wordBook } from "../src/core/word-book";
import { courses } from "../src/courses";
import { recentAnswers, saveAnswer, saveFixed } from "../src/data/answers";
import { backup, database, deleteAll, migrate, restore } from "../src/data/database";
import { correctAnswers, reviewStates, reviewTimes, saveReview } from "../src/data/reviews";
import { exerciseTimes, finishedLessons, markExerciseDone, parseTime } from "../src/data/settings";

const course = courses[0];
afterEach(deleteAll);

test("a review is stored and read back", () => {
  const db = database(course);
  const state = { ...newState(7, "toTarget"), dueAt: 2, lastReviewedAt: 1, ease: 2.6 };
  saveReview(db, state, 5);
  expect(reviewStates(db)).toEqual([state]);
  expect(correctAnswers(db)).toEqual([{ wordId: 7, count: 1, firstAt: 1 }]);
});

test("a finished lesson counts once, a repeat as an exercise", () => {
  const db = database(course);
  markExerciseDone(db, "articles");
  expect(finishedLessons(db)).toEqual(new Set(["articles"]));
  expect(exerciseTimes(db)).toHaveLength(1);
  markExerciseDone(db, "articles");
  expect(exerciseTimes(db)).toHaveLength(2);
});

test("times written by the Flutter version are local", () => {
  expect(parseTime("2026-12-24T22:43:05.056943")).toBe(
    new Date(2026, 11, 24, 22, 43, 5, 56).getTime(),
  );
});

test("a backup brings progress back, and a wrong file changes nothing", () => {
  saveReview(database(course), { ...newState(7, "toKnown"), lastReviewedAt: 1 }, 5);
  const file = backup(course);
  deleteAll();
  restore(course, file);
  expect(reviewStates(database(course))).toHaveLength(1);
  expect(() => restore(course, new TextEncoder().encode("not a database"))).toThrow();
  expect(reviewStates(database(course))).toHaveLength(1);
});

test("answers from before mistakes could be fixed are kept", () => {
  const db = database(course);
  const miss: Answer = {
    skill: "grammar",
    topic: "grammar:x",
    item: "1",
    question: "I want ___ go.",
    given: "for",
    correct: "to",
    note: "",
    right: false,
    firstTry: true,
    at: Date.now(),
  };
  saveAnswer(db, miss);
  db.execSync("ALTER TABLE answer_log DROP COLUMN fixed_at; PRAGMA user_version = 3");
  migrate(db);
  const book = wordBook(course.content().vocabulary, course);
  expect(recentAnswers(db, book)).toEqual([miss]);
  saveFixed(db, miss, 5);
  expect(recentAnswers(db, book)).toEqual([{ ...miss, fixedAt: 5 }]);
});

test("a word is as strong as its weaker side", () => {
  const { vocabulary: words } = course.content();
  const state = (word: number, direction: Direction, repetitions: number) => ({
    ...newState(words[word].id, direction),
    repetitions,
  });
  const states = [
    state(0, "toKnown", 4),
    state(1, "toKnown", 4),
    state(1, "toTarget", 1),
    state(2, "toKnown", 0),
  ];
  const { levels } = computeStats(
    { words, states, correct: [], reviewTimes: [], exerciseTimes: [] },
    Date.now(),
  );
  expect(levels[0].strength).toEqual({ strong: 1, growing: 1, weak: 1 });
});

/** `FLUTTER_BACKUP=file.db npm test` checks a real backup. */
const real = process.env.FLUTTER_BACKUP;
(real ? test : test.skip)("a real backup keeps its progress", () => {
  restore(course, new Uint8Array(readFileSync(real!)));
  const db = database(course);
  const { vocabulary: words } = course.content();
  const lastExercise = Math.max(...exerciseTimes(db));
  const stats = computeStats(
    {
      words,
      states: reviewStates(db),
      correct: correctAnswers(db),
      reviewTimes: reviewTimes(db),
      exerciseTimes: exerciseTimes(db),
    },
    lastExercise,
  );
  const answers = recentAnswers(db, wordBook(words, course), lastExercise);
  console.log(JSON.stringify({ ...stats, answers: answers.length }));
  expect(stats.learned).toBeGreaterThan(0);
});
