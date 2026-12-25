import { fireEvent, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { act } from "react";
import { readFileSync } from "node:fs";
import { courses } from "../src/courses";
import { markExam, writeExam } from "../src/ai/exam";
import { promptFor } from "../src/core/prompt";
import { reviewStates } from "../src/data/reviews";
import { saveExam } from "../src/data/settings";
import { tr } from "../src/languages/tr";
import { restoreProgress, switchCourse, useApp } from "../src/state/app";
import { cardChoice, sessionCards, writeCards } from "../src/state/cards";

jest.mock("lottie-react-native", () => "LottieView");
jest.mock("../src/device/celebration", () => ({ celebrate: () => () => {} }));
jest.mock("../src/device/reminders", () => ({ scheduleReminders: async () => {} }));
jest.mock("../src/device/speech", () => ({
  speak: jest.fn(),
  praise: jest.fn(),
  stopSpeaking: jest.fn(),
  speeds: { slow: 0.6, normal: 0.9, fast: 1.2 },
}));
jest.mock("../src/device/microphone", () => ({ canListen: async () => false, listen: jest.fn() }));
jest.mock("../src/ai/exam", () => ({ writeExam: jest.fn(), markExam: jest.fn() }));
jest.mock("expo-secure-store", () => ({
  getItem: () => "sk-or-test",
  setItem: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const open = async (initialUrl: string) => {
  await renderRouter("src/app", { initialUrl });
};

const routes = [
  "/",
  "/vocabulary",
  "/grammar",
  "/practice",
  "/lesson",
  "/progress",
  "/speaking",
  "/role-play",
  "/writing",
  "/reading",
  "/listening",
  "/exam",
  "/profile",
  "/api-key",
  "/advanced",
  "/about",
  "/streak",
];

describe.each(courses.map((c) => c.id))("%s", (id) => {
  beforeAll(() => {
    const course = courses.find((c) => c.id === id)!;
    const saved = process.env.FLUTTER_BACKUP;
    if (id === "english" && saved) restoreProgress(course, readFileSync(saved));
    else switchCourse(course);
  });

  test.each(routes)("%s opens", async (route) => {
    await open(route);
    expect(screen.queryByText(/Unmatched/)).toBeNull();
  });

  test("the study buddy likes to be petted", async () => {
    await open("/");
    await act(async () => fireEvent.press(screen.getByLabelText(tr("Study buddy"))));
    expect(screen.getByText(tr("Hihi, that tickles!"))).toBeTruthy();
  });

  test("a grammar lesson can be practised", async () => {
    await open(`/grammar/${useApp.getState().grammar[0].id}`);
    const buttons = screen.getAllByRole("button");
    await act(async () => fireEvent.press(buttons.at(-1)!));
    expect(screen.getByText("1 / 10")).toBeTruthy();
  });

  const hold = (text: string) =>
    act(async () => {
      const word = screen.getAllByText(text)[0];
      fireEvent(word, "touchStart");
      fireEvent(word, "longPress");
    });
  const closeSheet = () =>
    act(async () => fireEvent.press(screen.getAllByLabelText(tr("Back")).at(-1)!));

  test("a word on a button can be held, and the button still works", async () => {
    await open("/practice");
    await hold(tr("Speaking"));
    expect(screen.getByText(tr("Open in Google Translate"))).toBeTruthy();
    expect(screen.getByText(tr("Say a sentence out loud."))).toBeTruthy();
    await closeSheet();
    await act(async () => fireEvent.press(screen.getAllByText(tr("Speaking"))[0]));
    expect(screen.getByText(tr("Say it out loud:"))).toBeTruthy();
  });

  test("a flashcard does not give its answer away", async () => {
    const [card] = sessionCards({ answerIn: "toKnown", levels: ["a1"] });
    await open("/");
    await act(async () =>
      router.push({ pathname: "/study", params: { cards: writeCards([card]) } }),
    );
    await hold(useApp.getState().book.byId(card.wordId)!.target);
    expect(screen.queryByText(tr("Open in Google Translate"))).toBeNull();
  });

  test("holding a word translates it", async () => {
    const { grammar, book } = useApp.getState();
    const examples = grammar.flatMap((g) =>
      g.sections.flatMap((s) => (s.examples ?? []).map((e) => ({ id: g.id, target: e.target }))),
    );
    const word = (target: string) => target.split(/\s+/).find((w) => /^\p{L}+$/u.test(w) && book.byTarget(w));
    const example = examples.find((e) => word(e.target))!;
    const held = word(example.target)!;
    await open(`/grammar/${example.id}`);
    const meaning = book.byTarget(held)!.known.join(", ");
    const shown = () => screen.queryAllByText(meaning).length;
    const before = shown();
    await hold(held);
    expect(shown()).toBeGreaterThan(before);
    await closeSheet();
    expect(shown()).toBe(before);
  });

  test("an exam can be started, handed in and left", async () => {
    const question = { id: "q1", prompt: "Pick one", options: ["yes", "no"] };
    const part = { section: "grammar", instructions: "", passage: "", passage_title: "" };
    jest.mocked(writeExam)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({
        level: "a1",
        parts: [{ ...part, questions: [question] }],
      } as unknown as Awaited<ReturnType<typeof writeExam>>);
    const mark = { id: "q1", score: 100, expected: "yes", explanation: "" };
    jest.mocked(markExam).mockResolvedValueOnce({ marks: [mark], feedback: "Well done." });
    const press = (label: string) =>
      act(async () => fireEvent.press(screen.getAllByText(tr(label)).at(-1)!));
    await open("/exam");
    await press("Start exam");
    await press("Try again");
    await press("yes");
    await press("Submit");
    act(() => {
      if (screen.queryByText("Well done.") === null) router.back(); // The streak is on top.
    });
    expect(screen.getByText("Well done.")).toBeTruthy();
    await press("New exam");
    expect(screen.getByText(tr("Start exam"))).toBeTruthy();
  });

  test("a past exam opens from its tab", async () => {
    const taken_at = new Date().toISOString();
    const exam = { level: "a2", parts: [] };
    const attempt = { taken_at, exam, answers: {}, marks: [], feedback: "Read more." };
    saveExam(useApp.getState().db, taken_at, JSON.stringify(attempt));
    await open("/exam");
    await act(async () => fireEvent.press(screen.getByText(/^A2 — /)));
    expect(screen.getByText("Read more.")).toBeTruthy();
  });

  test("a card answered twice at once counts once", async () => {
    const [card] = sessionCards({ answerIn: "toKnown", levels: ["a1"] });
    const { book, course, db, answers } = useApp.getState();
    const prompt = promptFor(book.byId(card.wordId)!, card.direction, { course, book });
    await open("/");
    await act(async () =>
      router.push({ pathname: "/study", params: { cards: writeCards([card]) } }),
    );
    const input = screen.getByPlaceholderText(/./);
    await act(async () => fireEvent.changeText(input, prompt.accepted[0]));
    await act(async () => {
      fireEvent(input, "submitEditing");
      fireEvent(input, "submitEditing");
    });
    expect(useApp.getState().answers).toHaveLength(answers.length + 1);
    expect(useApp.getState().answers.at(-1)).toMatchObject({ right: true, skill: "words" });
    const state = reviewStates(db).find(
      (s) => s.wordId === card.wordId && s.direction === card.direction,
    );
    expect(state!.lastReviewedAt).toBeGreaterThan(Date.now() - 60_000);
  });
});

test("an unknown address is not mistaken for a screen", async () => {
  await open("/nowhere");
  expect(screen.getByText(/Unmatched/)).toBeTruthy();
});
