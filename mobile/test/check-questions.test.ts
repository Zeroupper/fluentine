import { chat } from "../src/ai/chat";
import { checkQuestions, choiceTasks, filled } from "../src/ai/check-questions";

jest.mock("../src/ai/chat", () => ({
  ...jest.requireActual("../src/ai/chat"),
  chat: jest.fn(),
}));

const question = {
  question: "My teacher had the ___ book as my student.",
  options: ["same", "the same", "similar"],
  correct_index: 0,
};
const judge = (...questions: boolean[][]) =>
  jest.mocked(chat).mockResolvedValueOnce({
    questions: questions.map((options) => ({
      options: options.map((correct, i) => ({ why: `why ${i}`, correct })),
    })),
  });

test("the checker reads whole sentences and is not told the answer", async () => {
  judge([true, false, false]);
  await checkQuestions([question]);
  const { user } = jest.mocked(chat).mock.lastCall![0];
  expect(user).toContain("2) My teacher had the the same book as my student.");
  expect(user).not.toMatch(/correct/i);
});

test("without a gap the options stand alone", () => {
  expect(filled({ question: "Who came?", options: ["Anna", "Ben"] })).toEqual(["Anna", "Ben"]);
});

test.each([
  ["one right answer", [[true, false, false]], 1],
  ["two right answers", [[true, false, true]], 0],
  ["another right answer", [[false, true, false]], 0],
  ["no right answer", [[false, false, false]], 0],
  ["an option not judged", [[true, false]], 0],
  ["a question not judged", [], 0],
])("%s", async (_, judged, kept) => {
  judge(...judged);
  expect(await checkQuestions([question])).toHaveLength(kept);
});

test("a task says why each option is right or wrong", async () => {
  judge([true, false, false], [true, false, false]);
  const tasks = await choiceTasks([question, question], "tutor:Same", 1);
  expect(tasks).toEqual([
    expect.objectContaining({ explanation: "why 0", why: ["why 0", "why 1", "why 2"] }),
  ]);
});

test("a question whose answer is not among the options is left out", async () => {
  judge([false, false, false]);
  expect(await checkQuestions([{ ...question, correct_index: 7 }])).toEqual([]);
});
