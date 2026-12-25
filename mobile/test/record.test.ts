import type { Answer } from "../src/core/answers";
import { openMistake, studentRecord } from "../src/core/record";

const answer = (over: Partial<Answer>): Answer => ({
  skill: "lesson",
  topic: "tutor:Verbs with to",
  item: "",
  question: "I want ___ go.",
  given: "for",
  correct: "to",
  note: "",
  right: false,
  firstTry: true,
  at: Date.now(),
  ...over,
});

test("the tutor is told the mistakes and how its own lessons went", () => {
  const record = studentRecord([answer({}), answer({ right: true })], "a2", Date.now());
  expect(record).toContain("Level: A2");
  expect(record).toContain("Student: for | Correct: to");
  expect(record).toContain("Verbs with to: 1/2");
});

test("the home page quotes the newest mistake not put right since", () => {
  const answer = (item: string, right: boolean, at: number) => ({
    skill: "grammar" as const,
    topic: "grammar:to",
    item,
    question: "I want ___ go.",
    given: right ? "to" : "at",
    correct: "to",
    note: "",
    right,
    firstTry: true,
    at,
  });
  const answers = [answer("1", false, 1), answer("2", false, 2), answer("2", true, 3)];
  expect(openMistake(answers, 0)).toEqual({
    given: "I want at go.",
    correct: "I want to go.",
    item: "1",
  });
  expect(openMistake(answers, 2)).toBeUndefined();
});
