import type { Level } from "../src/core/level";
import type { Answer, Skill } from "../src/core/answers";
import {
  betterLevel,
  fittingLevel,
  placedLevel,
  scoresOf,
  skillChecks,
  checksRecord,
  improvement,
  points,
  weakestFirst,
  type Check,
} from "../src/core/check";
import { writtenMistakes } from "../src/core/spoken";
import { weekday, weekStart } from "../src/core/days";
import { daysOf, nextWeek, plannedFor, refocus, type Week } from "../src/core/week";

const at = (day: number, hour = 12) => new Date(2026, 10, 16 + day, hour).getTime(); // From a Monday.
const week = (done: number[] = []): Week => ({
  start: weekStart(at(0)),
  focus: ["listening", "speaking"],
  done,
});

test("a week starts on Monday, also when the clocks change in it", () => {
  expect(weekday(at(0))).toBe(0);
  expect(weekStart(at(6, 23))).toBe(at(0, 0));
  expect(weekStart(new Date(2026, 9, 25, 23).getTime())).toBe(new Date(2026, 9, 19).getTime());
});

const check = (at: number, scores: Check["scores"] = { words: 50 }): Check => ({ at, level: "a1", scores });

test("the weak skills have their day, and Saturday is the test", () => {
  const plan = ["lesson", "listening", "lesson", "speaking", "lesson", "exam", "lesson"];
  expect(daysOf(week())).toEqual(plan);
  expect(plannedFor(week([5]), daysOf(week()), at(6))).toEqual({ day: 6, skill: "lesson" });
});

test("a missed test waits on Sunday, and none comes right after another", () => {
  expect(plannedFor(week(), daysOf(week()), at(6))).toEqual({ day: 5, skill: "exam" });
  expect(daysOf(week(), check(at(4)))[5]).toBe("lesson");
  expect(daysOf(week(), check(at(1)))[5]).toBe("exam");
  // The one of this Saturday itself, and a beginner who was not tested.
  expect(daysOf(week(), check(at(5)))[5]).toBe("exam");
  expect(daysOf(week(), check(at(5), {}))[5]).toBe("lesson");
});

test("the tutor only changes the days to come", () => {
  expect(refocus(week(), ["reading", "words"], at(0))).toEqual(["reading", "words"]);
  expect(refocus(week(), ["reading", "words"], at(1))).toEqual(["listening", "reading"]);
  expect(refocus(week(), ["listening"], at(1))).toEqual(["listening", "speaking"]);
  expect(refocus(week(), ["reading", "words"], at(3))).toEqual(["listening", "speaking"]);
});

test("the next week knows how much of the last one was done", () => {
  expect(nextWeek(week([0, 1, 5]), ["reading", "words"], at(7)).doneBefore).toBe(3);
  expect(nextWeek(week([0]), ["reading", "words"], at(14)).doneBefore).toBeUndefined();
});

test("a higher level never looks like getting worse", () => {
  const checks = [
    { at: at(0), level: "a1", scores: { reading: 90 } },
    { at: at(7), level: "a2", scores: { reading: 40, words: 50 } },
  ] as const;
  const [reading, words] = improvement([...checks]);
  expect(points(reading.latest)).toBeGreaterThan(points(reading.first));
  expect(words.times).toBe(1);
  expect(checksRecord([...checks], at(8))).toContain("8 days ago, level A1: reading 90%");
});

test("the weakest skill comes first, by tests and practice", () => {
  const checks = [{ at: at(0), level: "a1" as const, scores: { listening: 30, reading: 90 } }];
  const missed = Array.from({ length: 5 }, (_, i) => ({
    at: at(1),
    skill: "grammar",
    topic: "grammar:x",
    item: String(i),
    question: "?",
    given: "a",
    correct: "b",
    right: false,
    firstTry: true,
  })) as Answer[];
  const skills: Skill[] = ["reading", "listening", "grammar"];
  expect(weakestFirst(skills, { checks, answers: missed, level: "a1" }, at(2))).toEqual([
    "grammar",
    "listening",
    "reading",
  ]);
});

test("another level is offered after a test that was too easy or too hard", () => {
  const checks = (percent: number) => [
    { at: at(0), level: "a2" as const, scores: {} },
    { at: at(7), level: "a2" as const, scores: { reading: percent } },
  ];
  expect(betterLevel(checks(95), "a2")).toBe("b1");
  expect(betterLevel(checks(60), "a2")).toBeUndefined();
  expect(betterLevel(checks(20), "a2")).toBe("a1");
  expect(betterLevel(checks(20), "a1")).toBeUndefined();
});

test("the level is the one that fits, over all parts of the test", () => {
  expect(fittingLevel({ level: "a2", percent: 0 })).toBe("a1");
  expect(fittingLevel({ level: "a2", percent: 60 })).toBe("a2");
  expect(fittingLevel({ level: "a2", percent: 90 })).toBe("b1");
  expect(fittingLevel({ level: "b1", percent: 90 })).toBe("b1");
  expect(fittingLevel({ level: "a1", percent: 0 })).toBe("a1");
  expect(placedLevel(["a1"])).toBe("a1");
  expect(placedLevel(["b1", "a1"])).toBe("a2");
  expect(placedLevel(["a2", "a2", "a1", "a2"])).toBe("a2");
});

test("each skill is scored where it got hard, not wiped out by a harder level", () => {
  const rounds = [
    { at: 1, level: "a1" as const, scores: { words: 90, grammar: 88, listening: 40 } },
    { at: 2, level: "a2" as const, scores: { words: 60, grammar: 0, listening: 70 } },
    { at: 3, level: "b1" as const, scores: { words: 20, grammar: 50, listening: 10 } },
  ];
  expect(skillChecks(rounds)).toEqual([
    { at: 1, level: "a1", scores: { grammar: 88, listening: 40 } },
    { at: 3, level: "b1", scores: { words: 20 } },
  ]);
});

test("words too many in a sentence written down are mistakes", () => {
  expect(writtenMistakes("I do not have a cat", "I have a cat.")).toBe(2);
  expect(writtenMistakes("i haven’t a dog", "I haven't a cat.")).toBe(1);
});

test("a sentence written down counts for the words that were heard", () => {
  const answer = { topic: "say:x", item: "", question: "?", note: "", right: false, firstTry: true, at: 0 };
  expect(
    scoresOf([
      { ...answer, skill: "listening", given: "i have a", correct: "I have a cat." },
      { ...answer, skill: "listening", given: "why not", correct: "Where is it?" },
      { ...answer, skill: "grammar", given: "a", correct: "an" },
      { ...answer, skill: "grammar", given: "an", correct: "an", right: true },
      { ...answer, skill: "grammar", given: "an", correct: "an", right: true },
    ]),
  ).toEqual({ listening: 38, grammar: 67 });
});
