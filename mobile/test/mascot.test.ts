import { addDays, dayOf } from "../src/core/days";
import { daysAway, moodOf } from "../src/core/mascot";

const today = dayOf(new Date(2026, 11, 25).getTime());
const at = (hour: number) => new Date(today).setHours(hour);
const mood = (daysAgo: number[], hour: number, streak = daysAgo.length) =>
  moodOf({ activeDays: daysAgo.map((d) => addDays(today, -d)), streak }, at(hour));

test("the mascot feels how the work is going", () => {
  expect(mood([], 12)).toBe("waving");
  expect(mood([], 20)).toBe("waving");
  expect(mood([1], 12)).toBe("waving");
  expect(mood([1], 20)).toBe("worried");
  expect(mood([1, 0], 12)).toBe("excited");
  expect(mood([1, 0], 23)).toBe("sleepy");
  expect(mood([1], 1)).toBe("sleepy");
  expect(mood([2], 12)).toBe("sad");
  expect(mood([2], 20)).toBe("sad");
});

test("only full days count as away", () => {
  expect(daysAway([], at(12))).toBe(0);
  expect(daysAway([today], at(12))).toBe(0);
  expect(daysAway([addDays(today, -1)], at(12))).toBe(0);
  expect(daysAway([addDays(today, -9), addDays(today, -4)], at(12))).toBe(3);
});
