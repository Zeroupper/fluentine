import { chat } from "../src/ai/chat";
import { markExam } from "../src/ai/exam";
import type { Exam } from "../src/core/exam";

jest.mock("../src/ai/chat", () => ({
  ...jest.requireActual("../src/ai/chat"),
  chat: jest.fn(),
}));

test("what was chosen is marked here, also when the AI gets it wrong or skips it", async () => {
  const choice = { prompt: "She ___ here.", options: ["is", "are"], correct_index: 0 };
  const part = { instructions: "", passage: "", passage_title: "" };
  const exam: Exam = {
    level: "a1",
    parts: [
      { ...part, section: "grammar", questions: ["1", "2", "3"].map((id) => ({ ...choice, id })) },
      {
        ...part,
        section: "writing",
        questions: [{ id: "4", prompt: "Who are you?", options: [], correct_index: -1 }],
      },
    ],
  };
  const mark = { explanation: "Because.", expected: "is" };
  jest.mocked(chat).mockResolvedValueOnce({
    marks: [
      { ...mark, id: "1", score: 0 },
      { ...mark, id: "2", score: 100 },
      { ...mark, id: "4", score: 80 },
    ],
    overall_feedback: "Good.",
  });
  const { marks } = await markExam(exam, { 1: "is", 2: "are", 3: "is", 4: "I am Anna." });
  expect(marks.map((m) => m.score)).toEqual([100, 0, 100, 80]);
});
