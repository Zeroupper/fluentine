import type { Answer } from "../src/core/answers";
import { history, ticks } from "../src/core/history";
import {
  isAboutText,
  mistakeAreas,
  openMistakes,
  quotableMistake,
  studentRecord,
} from "../src/core/record";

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

test("the tutor is told the open mistakes and how its own lessons went", () => {
  const now = Date.now();
  const answers = [
    answer({ item: "a", given: "at", fixedAt: now }),
    answer({ item: "c" }),
    answer({ item: "d", right: true }),
  ];
  const mistakes = openMistakes(answers);
  const record = studentRecord({ answers, mistakes, level: "a2" }, now);
  expect(record).toContain("Level: A2");
  expect(record).toContain("0. lesson, 0 days ago. Task: I want ___ go. | Student: for");
  expect(record).not.toContain("Student: at");
  expect(record).toContain("Verbs with to: 1/3");
});

test("a mistake is open until it is right first time or fixed by a lesson", () => {
  const open = (...answers: Answer[]) => openMistakes(answers).length;
  expect(open(answer({}), answer({}))).toBe(1);
  expect(open(answer({}), answer({ right: true, firstTry: false }))).toBe(1);
  expect(open(answer({}), answer({ right: true }))).toBe(0);
  // Two corrections of one text.
  expect(open(answer({}), answer({ correct: "went" }))).toBe(2);
  expect(open(answer({ fixedAt: 1 }))).toBe(0);
  expect(open(answer({ fixedAt: 1 }), answer({}))).toBe(1);
});

test("the history adds up the words and counts the mistakes left to fix", () => {
  const now = new Date(2026, 11, 25, 12).getTime();
  const at = (day: number) => new Date(2026, 11, day, 9).getTime();
  const mistakes = [
    answer({ item: "right later", at: at(23) }),
    answer({ item: "fixed", at: at(23), fixedAt: at(25) }),
    answer({ item: "open", at: at(24) }),
    answer({ item: "right later", at: at(24), right: true }),
    answer({ item: "open", at: at(25), right: true, firstTry: false }),
    answer({ skill: "reading", topic: "reading", at: at(25) }),
  ];
  const days = history([at(1), at(24), at(25), at(25)], mistakes, now);
  expect(days).toHaveLength(25);
  expect(days.at(-2)).toMatchObject({ words: 2, newWords: 1, mistakes: 2 });
  expect(days.at(-3)).toMatchObject({ mistakes: 2 });
  expect(days.at(-1)).toMatchObject({ words: 4, newWords: 2, mistakes: 1 });
  expect(history([], [], now)).toHaveLength(7);
  expect(history([new Date(2026, 0, 1).getTime()], [], now)[0]).toMatchObject({ words: 1 });
  expect(history([new Date(2026, 0, 1).getTime()], [], now)).toHaveLength(30);
});

test("a sentence said wrong is fixed by building it", () => {
  const said = answer({ topic: "say:I eat.", question: "Say it out loud" });
  const built = answer({ topic: "say:I eat.", question: "Listen and build", right: true });
  expect(openMistakes([said, built])).toEqual([]);
});

test("open mistakes are counted by what they were in, also those of lessons and exams", () => {
  const word = { topic: "word:1:en_hu" };
  const answers = [
    answer({ skill: "words", topic: "word:2:en_hu", at: 1 }),
    answer({}),
    answer(word),
    answer({ ...word, skill: "words" }),
    answer({ skill: "exam", topic: "exam:vocabulary" }),
    answer({ skill: "listening", topic: "listening" }),
    answer({ skill: "speaking", topic: "say:I eat." }),
    answer({ skill: "speaking", topic: "say:I eat.", right: true }),
  ];
  expect(mistakeAreas(answers, 2)).toEqual([
    { skill: "words", count: 2 },
    { skill: "grammar", count: 1 },
    { skill: "listening", count: 1 },
  ]);
});

test("only questions about a text are about a text", () => {
  expect(isAboutText(answer({ topic: "exam:reading" }))).toBe(true);
  expect(isAboutText(answer({ topic: "listening" }))).toBe(true);
  expect(isAboutText(answer({ topic: "say:I like reading." }))).toBe(false);
});

test("a chart has a few round numbers on its side", () => {
  expect(ticks(0)).toEqual([0, 1]);
  expect(ticks(8)).toEqual([0, 2, 4, 6, 8]);
  expect(ticks(41)).toEqual([0, 20, 40, 60]);
  expect(ticks(548)).toEqual([0, 200, 400, 600]);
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
  expect(quotableMistake(answers, 0, () => true)).toMatchObject({
    given: "I want at go.",
    correct: "I want to go.",
    mistake: { item: "1" },
  });
  expect(quotableMistake(answers, 2, () => true)).toBeUndefined();
});
