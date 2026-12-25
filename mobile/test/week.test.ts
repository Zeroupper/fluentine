import type { Level } from "../src/core/level";
import type { Answer, Skill } from "../src/core/answers";
import {
  betterLevel,
  placedLevel,
  checksRecord,
  improvement,
  points,
  weakestFirst,
  type Check,
} from "../src/core/check";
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

test("the level is where the questions got hard, not one that was far too hard", () => {
  const check = (level: Level, percent: number) => ({ at: 0, level, scores: { words: percent } });
  expect(placedLevel(check("a2", 0))).toBe("a1");
  expect(placedLevel(check("a2", 60))).toBe("a2");
  expect(placedLevel(check("b1", 90))).toBe("b1");
  expect(placedLevel(check("a1", 0))).toBe("a1");
  expect(placedLevel({ at: 0, level: "a1", scores: {} })).toBe("a1");
  // Halfway between the questions and the conversation.
  expect(placedLevel(check("b1", 90), "a1")).toBe("a2");
  expect(placedLevel(check("a1", 60), "a2")).toBe("a2");
});
