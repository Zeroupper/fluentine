import { fireEvent, render, screen } from "@testing-library/react-native";
import { router, Stack } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { act } from "react";
import { readFileSync } from "node:fs";
import { courses } from "../src/courses";
import { markExam, writeExam } from "../src/ai/exam";
import { answerTalk, markTalk } from "../src/ai/talk";
import { SentenceBuilder } from "../src/components/sentence-builder";
import { TaskRunner } from "../src/components/task-runner";
import { promptFor } from "../src/core/prompt";
import type { Task } from "../src/core/task";
import { reviewStates } from "../src/data/reviews";
import { saveExam } from "../src/data/settings";
import { playVerdict } from "../src/device/sounds";
import { canListen, listen } from "../src/device/microphone";
import { speak } from "../src/device/speech";
import { tr } from "../src/languages/tr";
import { logAnswer, restoreProgress, switchCourse, useApp } from "../src/state/app";
import { cardChoice, sessionCards, writeCards } from "../src/state/cards";
import { allChecks, saveLevelCheck, saveWeekly } from "../src/state/checks";
import { goals, saveGoals } from "../src/state/goals";
import { currentWeek, writeReview } from "../src/state/week";
import { finishLesson, writeLesson } from "../src/state/today";

jest.mock(
  "lottie-react-native",
  () =>
    class extends jest.requireActual("react").Component {
      play() {}
      render() {
        return null;
      }
    },
);
jest.mock("../src/device/celebration", () => ({ celebrate: () => () => {} }));
jest.mock("../src/device/reminders", () => ({ scheduleReminders: async () => {} }));
jest.mock("../src/device/speech", () => ({
  speak: jest.fn(),
  praise: jest.fn(),
  stopSpeaking: jest.fn(),
  speeds: { slow: 0.6, normal: 0.9, fast: 1.2 },
}));
jest.mock("../src/device/sounds", () => ({ playVerdict: jest.fn() }));
jest.mock("../src/device/microphone", () => ({
  canListen: jest.fn(async () => false),
  micWorks: () => true,
  listen: jest.fn(),
}));
jest.mock("../src/ai/talk", () => ({
  startTalk: jest.fn(async () => ({
    title: "At the café",
    situation: "You are in a café.",
    role: "a waitress",
    opening: "Hi. What can I get for you?",
  })),
  answerTalk: jest.fn(async () => ({ say: "Here you are. Goodbye!", isOver: true })),
  markTalk: jest.fn(async () => ({
    level: "a2",
    percent: 60,
    summary: "You got your coffee.",
    good: "You were polite.",
    focus: "Articles.",
    mistakes: [
      {
        question: "Hi. What can I get for you?",
        said: "i want coffee",
        better: "I want a coffee",
        why: "A coffee is one cup.",
      },
    ],
  })),
}));
jest.mock("../src/ai/reading", () => ({
  readingExercise: jest.fn(async (topic: string) => ({
    title: topic,
    text: `A text about ${topic}.`,
    questions: [
      { question: "What is it?", options: ["A text", "A dog"], correct_index: 0, why: ["Yes.", "No."] },
    ],
    glossary: [],
  })),
}));
jest.mock("../src/ai/writing", () => ({
  writingPrompt: jest.fn(async () => "What did you do yesterday?"),
  evaluateWriting: jest.fn(async () => ({
    score: 90,
    is_correct: true,
    corrected: "I went home.",
    errors: [],
    explanation: "Well written.",
  })),
}));
jest.mock("../src/ai/exam", () => ({ writeExam: jest.fn(), markExam: jest.fn() }));
jest.mock("../src/ai/tutor", () => ({
  tutorLesson: async () => ({
    message: "You keep leaving out “to”.",
    title: "Verbs with to",
    about: "I want to go.",
    mistakes: [0],
    tasks: [
      {
        kind: "choice",
        topic: "tutor:Verbs with to",
        item: "",
        question: "I want ___ go.",
        options: ["to", "for", "at"],
        correctIndex: 0,
        explanation: "want to",
      },
    ],
  }),
}));
jest.mock("../src/ai/review", () => ({
  weekReview: async () => ({
    summary: "A good week.",
    better: "Words: A1 60% to A1 80%.",
    missing: "Small words.",
    plan: "Listening.",
    tip: "Say it out loud.",
    focus: ["listening", "speaking"],
  }),
}));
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
  "/today",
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
  "/week",
  "/level-check",
  "/goals",
  "/talk",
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

  test("home shows every level that has words", async () => {
    await open("/");
    await act(async () => fireEvent.press(screen.getByText(tr("Word strength"))));
    const withWords = useApp.getState().stats.levels.filter((l) => l.words > 0);
    for (const { level } of withWords) {
      expect(screen.getByText(level.toUpperCase())).toBeTruthy();
    }
  });

  test("the study buddy likes to be petted", async () => {
    await open("/");
    await act(async () => fireEvent.press(screen.getByLabelText(tr("Study buddy"))));
    expect(screen.getByText(tr("Hihi, that tickles!"))).toBeTruthy();
  });

  test("home shows where it goes wrong, and a tap practises that", async () => {
    const before = useApp.getState().answers;
    for (const item of ["a", "b"]) {
      logAnswer({
        skill: "listening",
        topic: "listening",
        item,
        question: "?",
        given: "x",
        correct: "y",
        right: false,
        firstTry: true,
      });
    }
    await open("/");
    expect(screen.getByText(tr("Where it goes wrong").split(/(?<=\s)/)[0])).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByLabelText(`${tr("Listening")}: 2`)));
    expect(screen.getByText(tr("Start listening"))).toBeTruthy();
    useApp.setState({ answers: before });
  });

  test("one tap on home starts the lesson", async () => {
    await open("/");
    await act(async () => fireEvent.press(screen.getByText(tr("Start lesson"))));
    expect(screen.getByText("You keep leaving out “to”.")).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText(tr("Practise"))));
    expect(screen.getByText("I want ___ go.")).toBeTruthy();
  });

  test("a day of the chart can be touched", async () => {
    await open("/");
    const chart = screen.getByTestId("history");
    await act(async () => fireEvent(chart, "layout", { nativeEvent: { layout: { width: 300 } } }));
    await act(async () => fireEvent(chart, "responderGrant", { nativeEvent: { locationX: 0 } }));
    expect(chart.props.accessibilityValue.text).not.toBe(tr("Today"));
    await act(async () => fireEvent(chart, "responderMove", { nativeEvent: { locationX: 299 } }));
    expect(chart.props.accessibilityValue.text).toBe(tr("Today"));
  });

  test("a tutor lesson that goes well fixes the mistakes behind it", async () => {
    const miss = { skill: "grammar", topic: "grammar:x", question: "I want ___ eat." } as const;
    logAnswer({ ...miss, given: "for", correct: "to", right: false, firstTry: true });
    const { answers, course } = useApp.getState();
    const lesson = await writeLesson();
    // Quoted on the home page, and named by the tutor.
    expect(lesson.fixes).toEqual(Array(2).fill(expect.objectContaining({ ...miss, correct: "to" })));
    expect(finishLesson(lesson.tasks, [], lesson)).toBe(false);
    expect(useApp.getState().answers.at(-1)!.fixedAt).toBeUndefined();
    expect(finishLesson(lesson.tasks, lesson.tasks, lesson)).toBe(true);
    expect(useApp.getState().answers).toHaveLength(answers.length);
    // Also after the app is opened again.
    switchCourse(course);
    expect(useApp.getState().answers.at(-1)!.fixedAt).toBeDefined();
  });

  test("a grammar lesson can be practised", async () => {
    await open(`/grammar/${useApp.getState().grammar[0].id}`);
    const buttons = screen.getAllByRole("button");
    await act(async () => fireEvent.press(buttons.at(-1)!));
    expect(screen.getByText("1 / 10")).toBeTruthy();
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
    await act(async () => fireEvent(screen.getAllByText(held)[0], "longPress"));
    const meaning = book.byTarget(held)!.known.join(", ");
    expect(screen.getByText(meaning)).toBeTruthy();
    await act(async () => fireEvent.press(screen.getAllByLabelText(tr("Back")).at(-1)!));
    expect(screen.queryByText(meaning)).toBeNull();
  });

  test("a held word can be translated with the words around it", async () => {
    const asked = jest.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(["…"]));
    await open("/exam");
    const sentence = tr(
      "Five parts, each on its own screen: 20 grammar, 20 vocabulary, two reading texts, two recordings and two writing tasks. You can move back and forth between screens and submit everything at the end. The AI marks it and explains every mistake.",
    ).split(/(?<=\.)\s/)[0];
    const [first, second] = sentence.split(/(?<=\s)/);
    const last = () => decodeURIComponent(String(asked.mock.lastCall![0]).split("&q=")[1]);
    await act(async () => fireEvent(screen.getAllByText(first)[0], "longPress"));
    await act(async () => fireEvent.press(screen.getAllByText(second).at(-1)!));
    expect(last()).toBe((first + second).trim());
    await act(async () => fireEvent.press(screen.getByText(tr("Whole sentence"))));
    expect(last()).toBe(sentence);
    await act(async () => fireEvent.press(screen.getAllByLabelText(tr("Back")).at(-1)!));
    asked.mockRestore();
  });

  test("what the tutor says is translated into the language being learnt", async () => {
    const asked = jest.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const query = new URL(String(url)).searchParams;
      // Google leaves a word that is not in the language it comes from.
      const isQuoted = query.get("q") === "to";
      return Response.json([isQuoted && query.get("sl") === known ? "to" : `in ${query.get("tl")}`]);
    });
    const { course, hasKey } = useApp.getState();
    const [target, known] = [course.target, course.known].map((l) => l.locale.split("-")[0]);
    useApp.setState({ hasKey: true });
    await open("/today");
    const hold = async (text: string) => {
      await act(async () => fireEvent(screen.getByText(text), "longPress"));
      await act(async () => {});
    };
    const close = () =>
      act(async () => fireEvent.press(screen.getAllByLabelText(tr("Back")).at(-1)!));
    await hold("leaving ");
    expect(screen.getByText(`in ${target}`)).toBeTruthy();
    await close();
    await hold("“to”.");
    expect(screen.getByText(`in ${known}`)).toBeTruthy();
    await close();
    useApp.setState({ hasKey });
    asked.mockRestore();
  });

  test("words on Home can be held", async () => {
    await open("/");
    const first = tr("Mistakes left: {0}").split(/(?<=\s)/)[0];
    await act(async () => fireEvent(screen.getAllByText(first)[0], "longPress"));
    expect(screen.getByText(tr("Open in Google Translate"))).toBeTruthy();
    await act(async () => fireEvent.press(screen.getAllByLabelText(tr("Back")).at(-1)!));
  });

  test("only the instructions of a task can be held", async () => {
    const translation = () => screen.queryByText(tr("Open in Google Translate"));
    const hold = (text: string) =>
      act(async () => fireEvent(screen.getAllByText(text)[0], "longPress"));
    await open("/practice");
    await hold(tr("Speaking"));
    expect(translation()).toBeNull();
    await open("/speaking");
    await hold(tr("Say it out loud:").split(" ")[0] + " ");
    expect(translation()).toBeTruthy();
    await act(async () => fireEvent.press(screen.getAllByLabelText(tr("Back")).at(-1)!));
  });

  test("the button of a task stays below the part that scrolls", async () => {
    await open("/vocabulary");
    const inScroll = (label: string) => {
      let node = screen.getByText(tr(label)).parent;
      while (node && node.type !== "RCTScrollView") node = node.parent;
      return node !== null;
    };
    expect(inScroll("Level")).toBe(true);
    expect(inScroll("Start")).toBe(false);
  });

  test("a word is said when it is added to the sentence", async () => {
    const onChange = jest.fn();
    await render(<SentenceBuilder tiles={["good", "day"]} picked={[]} onChange={onChange} />);
    await act(async () => fireEvent(screen.getByText("day"), "accessibilityAction"));
    expect(speak).toHaveBeenLastCalledWith("day");
    expect(onChange).toHaveBeenCalledWith([1]);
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
    await act(async () => router.back());
    expect(screen.getByText(tr("Leave practice?"))).toBeTruthy();
    await press("Cancel");
    expect(screen.queryByText(tr("Leave practice?"))).toBeNull();
    await press("yes");
    await press("Submit");
    act(() => {
      if (screen.queryByText("Well done.") === null) router.back(); // The streak is on top.
    });
    expect(screen.getByText("Well done.")).toBeTruthy();
    jest.mocked(writeExam).mockClear().mockRejectedValueOnce(new Error("offline"));
    await press("Try again");
    expect(jest.mocked(writeExam).mock.lastCall![0]).toBe("a1");
    expect(screen.getByText(tr("Something went wrong, try again."))).toBeTruthy();
  });

  test("a link can't start an exam", async () => {
    jest.mocked(writeExam).mockClear();
    await open("/sit-exam?level=a2&taken=never");
    expect(screen.getByText(tr("Start exam"))).toBeTruthy();
    expect(writeExam).not.toHaveBeenCalled();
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
    expect(playVerdict).toHaveBeenLastCalledWith(true);
  });

  test("a finished task can be done again, or left", async () => {
    const [card] = sessionCards({ answerIn: "toKnown", levels: ["a1"] });
    const { book, course } = useApp.getState();
    const prompt = promptFor(book.byId(card.wordId)!, card.direction, { course, book });
    const press = (label: string) =>
      act(async () => fireEvent.press(screen.getAllByText(tr(label)).at(-1)!));
    const answer = async () => {
      const input = screen.getByPlaceholderText(/./);
      await act(async () => fireEvent.changeText(input, prompt.accepted[0]));
      await act(async () => fireEvent(input, "submitEditing"));
      await press("Next");
      act(() => {
        if (screen.queryByText(tr("Finish")) === null) router.back(); // The streak is on top.
      });
    };
    await open("/practice");
    await act(async () => router.push("/vocabulary"));
    await act(async () =>
      router.push({ pathname: "/study", params: { cards: writeCards([card]) } }),
    );
    await answer();
    await press("Try again");
    await answer();
    expect(useApp.getState().answers.at(-1)).toMatchObject({ right: true, firstTry: false });
    await press("Finish");
    expect(screen).toHavePathname("/practice");
  });

  test("a lesson done again does not count as a first try", async () => {
    const task: Task = {
      kind: "choice",
      topic: "t",
      item: "",
      question: "Pick",
      options: ["yes", "no"],
      correctIndex: 0,
      explanation: "",
    };
    const onDone = jest.fn();
    await renderRouter({
      _layout: () => <Stack />,
      index: () => <TaskRunner skill="lesson" tasks={[task]} isReplay onDone={onDone} />,
    });
    await act(async () => fireEvent.press(screen.getByText("yes")));
    expect(useApp.getState().answers.at(-1)).toMatchObject({ right: true, firstTry: false });
    await act(async () => fireEvent.press(screen.getByText(tr("Next"))));
    expect(onDone.mock.lastCall![0]).toHaveLength(1);
  });

  test("a sentence is written down after three plays at most", async () => {
    jest.mocked(speak).mockClear();
    const tasks = ["I have a black cat.", "Where is it?"].map(
      (sentence): Task => ({ kind: "writeDown", topic: `say:${sentence}`, item: "", sentence }),
    );
    const onDone = jest.fn();
    await renderRouter({
      _layout: () => <Stack />,
      index: () => <TaskRunner skill="listening" tasks={tasks} isTest onDone={onDone} />,
    });
    const press = (label: string) =>
      act(async () => fireEvent.press(screen.getAllByText(label).at(-1)!));
    const write = (text: string) =>
      act(async () =>
        fireEvent.changeText(screen.getByPlaceholderText(tr("Write the whole sentence")), text),
      );
    for (const left of [3, 2, 1]) {
      await press(tr("Play ({0} left)", left));
      await act(() => jest.advanceTimersByTimeAsync(1500));
    }
    await press(tr("No plays left"));
    expect(speak).toHaveBeenCalledTimes(3);
    await write("i have a blak cat");
    await press(tr("Check"));
    expect(screen.getByText(tr("Almost! Look closely"))).toBeTruthy();
    await press(tr("Next"));
    await write("There it");
    await press(tr("Check"));
    expect(screen.getByText(tr("Not quite"))).toBeTruthy();
    await press(tr("Next"));
    expect(onDone.mock.lastCall![0]).toEqual([tasks[0]]);
  });

  test("a wrong answer has its own sound", async () => {
    await open("/");
    const [card] = sessionCards({ answerIn: "toKnown", levels: ["a1"] });
    await act(async () =>
      router.push({ pathname: "/study", params: { cards: writeCards([card]) } }),
    );
    await act(async () => fireEvent.press(screen.getByText(tr("I don't know"))));
    expect(playVerdict).toHaveBeenLastCalledWith(false);
  });
});

describe("someone new", () => {
  const english = courses[0];
  const press = (label: string) =>
    act(async () => fireEvent.press(screen.getAllByText(tr(label)).at(-1)!));

  const setUp = async () => {
    await open("/");
    await press("Set up my tutor");
    expect(screen).toHavePathname("/goals");
    await press("Travel");
    await press("Next");
    expect(screen).toHavePathname("/goals"); // Not without the time.
    await press("{0} minutes".replace("{0}", "10"));
    await press("Next");
    expect(screen).toHavePathname("/level-check");
  };
  const failAll = async () => {
    while (screen.queryByText(tr("I don't know"))) {
      await press("I don't know");
      await press(screen.queryByText(tr("Got it")) ? "Got it" : "Next");
    }
  };
  /** The text to read is not understood, the one they write is good. */
  const readAndWrite = async () => {
    expect(screen.getByText(/^A text about/)).toBeTruthy();
    await failAll();
    expect(screen.getByText("What did you do yesterday?".split(" ")[0] + " ")).toBeTruthy();
    const input = screen.getByPlaceholderText(tr("Write your answer in {0}", tr("English")));
    await act(async () => fireEvent.changeText(input, "I went home."));
    await press("Check my writing");
    expect(allChecks().at(-1)?.scores).toEqual({ writing: 90 }); // Before going on.
    await press("Next");
  };
  /** The learner says `said` each time the microphone goes on. */
  const talking = (said: string) => {
    jest.mocked(canListen).mockResolvedValue(true);
    jest.mocked(speak).mockImplementation((_, options) => void setTimeout(() => options?.onDone?.()));
    jest.mocked(listen).mockImplementation((_, { onHeard, onEnd }) => {
      setTimeout(() => {
        if (said) onHeard([said]);
        onEnd();
      });
      return { stop: jest.fn(), cancel: jest.fn() };
    });
  };
  /** In steps, as what follows a change only happens after it is on the screen. */
  const wait = async (ms: number) => {
    for (let i = 0; i < 20; i++) await act(() => jest.advanceTimersByTimeAsync(ms / 20));
  };

  afterEach(() => {
    jest.mocked(canListen).mockResolvedValue(false);
    jest.mocked(speak).mockReset();
    jest.mocked(listen).mockReset();
  });

  beforeEach(() => {
    switchCourse(english);
    for (const table of ["settings", "answer_log", "review_log", "review_state"]) {
      useApp.getState().db.runSync(`DELETE FROM ${table}`);
    }
    switchCourse(english);
  });

  test("is asked how good they are, and gets a plan", async () => {
    await setUp();
    expect(goals()).toMatchObject({ why: ["Travel"], minutes: 10 });
    await press("Start");
    const { answers } = useApp.getState();
    await failAll();
    // A miss is not asked again, and nothing harder follows.
    expect(useApp.getState().answers.length - answers.length).toBe(20);
    act(() => router.back()); // The streak is on top.
    await readAndWrite();
    expect(useApp.getState().level).toBe("a1");
    expect(allChecks().map((c) => c.scores)).toEqual([
      { words: 0, grammar: 0, listening: 0 },
      { reading: 0 },
      { writing: 90 },
    ]);
    expect(screen.getByText("A good week.")).toBeTruthy();
    expect(currentWeek()).toMatchObject({ seen: true, review: { summary: "A good week." } });
    act(() => router.back());
    expect(screen).toHavePathname("/");
  });

  test("ends the setup with a conversation that gives the level", async () => {
    await setUp();
    talking("i want coffee");
    await press("Start");
    await failAll();
    act(() => router.back()); // The streak is on top.
    await readAndWrite();
    expect(screen.getByText("You are in a café.")).toBeTruthy();
    await press("Start talking");
    await wait(100);
    // The partner said goodbye, so it was marked.
    expect(jest.mocked(answerTalk).mock.lastCall?.[1]).toEqual([
      { by: "partner", text: "Hi. What can I get for you?" },
      { by: "learner", text: "i want coffee" },
    ]);
    expect(jest.mocked(markTalk).mock.lastCall?.[2]).toContain("Learns for: travel");
    expect(screen.getByText(tr("Your level: {0}", "A2"))).toBeTruthy();
    expect(screen.getByText("You got your coffee.")).toBeTruthy();
    expect(screen.getByText("A coffee is one cup.")).toBeTruthy();
    expect(useApp.getState().level).toBe("a2");
    expect(allChecks().map((c) => c.scores)).toEqual([
      { words: 0, grammar: 0, listening: 0 },
      { reading: 0 },
      { writing: 90 },
      { speaking: 60 },
    ]);
    expect(useApp.getState().answers.at(-1)).toMatchObject({ topic: "talk", right: false });
    await press("See my plan for the week");
    expect(screen).toHavePathname("/week");
  });

  test("who says nothing gets no marks", async () => {
    talking("");
    jest.mocked(markTalk).mockClear();
    await open("/talk");
    await press("Surprise me");
    await press("Start talking");
    await wait(100);
    // It waits for a tap after a few silences.
    expect(listen).toHaveBeenCalledTimes(3);
    await press("End the conversation");
    expect(markTalk).not.toHaveBeenCalled();
    expect(screen.getByText(tr("Pick a scene"))).toBeTruthy();
  });

  test("a talk goes on after a replay, and ends when the time is up", async () => {
    talking("i want coffee");
    jest.mocked(speak).mockImplementation(() => {}); // Stopped, or still speaking.
    await open("/talk");
    await press("Surprise me");
    await press("Start talking");
    expect(listen).not.toHaveBeenCalled();
    talking("i want coffee");
    jest.mocked(answerTalk).mockResolvedValue({ say: "And to drink?", isOver: false });
    await act(async () => fireEvent.press(screen.getByLabelText(tr("Listen"))));
    await wait(10);
    expect(listen).toHaveBeenCalled();
    jest.mocked(markTalk).mockClear();
    talking("");
    await wait(100);
    expect(markTalk).not.toHaveBeenCalled();
    await wait(181_000);
    expect(markTalk).toHaveBeenCalledTimes(1);
    // The streak is on top.
    expect(screen.getByText("You got your coffee.", { includeHiddenElements: true })).toBeTruthy();
  });

  test("a talk whose last answer fails is still marked", async () => {
    talking("i want coffee");
    jest.mocked(answerTalk).mockImplementationOnce(async () => {
      await new Promise((done) => setTimeout(done, 200_000));
      throw new Error("offline");
    });
    jest.mocked(markTalk).mockClear();
    await open("/talk");
    await press("Surprise me");
    await press("Start talking");
    await wait(100);
    await wait(190_000);
    expect(markTalk).not.toHaveBeenCalled();
    await wait(20_000);
    expect(markTalk).toHaveBeenCalledTimes(1);
  });

  test("ending a talk keeps what was just said", async () => {
    talking("");
    jest.mocked(listen).mockImplementation((_, { onHeard }) => {
      setTimeout(() => onHeard(["a tea please"]));
      return { stop: jest.fn(), cancel: jest.fn() };
    });
    await open("/talk");
    await press("Surprise me");
    await press("Start talking");
    await wait(100);
    await press("End the conversation");
    expect(jest.mocked(markTalk).mock.lastCall?.[1].at(-1)).toEqual({
      by: "learner",
      text: "a tea please",
    });
  });

  test("is asked again after four weeks what they learn for", async () => {
    saveGoals({ why: ["Work"], minutes: 5 });
    await open("/week");
    expect(screen.queryByText(tr("Is this still right?"))).toBeNull();
    const later = Date.now() + 29 * 24 * 60 * 60_000;
    const clock = jest.spyOn(Date, "now").mockReturnValue(later);
    await open("/week");
    await press("Yes, still right");
    expect(screen.queryByText(tr("Is this still right?"))).toBeNull();
    expect(goals()).toEqual({ why: ["Work"], minutes: 5, at: later });
    clock.mockRestore();
  });

  test("can learn without setting up the tutor", async () => {
    await open("/");
    expect(screen).toHavePathname("/");
    expect(screen.queryByText(tr("See my plan for the week"))).toBeNull();
    await press("Start lesson");
    expect(screen).toHavePathname("/today");
  });

  test("gets no second plan when the course changes during the review", async () => {
    const review = writeReview();
    switchCourse(courses[1]);
    useApp.getState().db.runSync("DELETE FROM settings");
    await review;
    expect(currentWeek().review).toBeUndefined();
  });

  test("a level check done again soon replaces the last one", () => {
    const day = 24 * 60 * 60_000;
    const check = (at: number, grammar: number) => ({ at, level: "a1" as const, scores: { grammar } });
    saveLevelCheck([check(0, 10)]);
    saveLevelCheck([check(20 * day, 0)]);
    saveWeekly(check(20 * day, 50));
    saveLevelCheck([check(21 * day, 60)]);
    saveLevelCheck([{ at: 21 * day, level: "a1", scores: { writing: 70 } }]);
    expect(allChecks().map((c) => c.scores)).toEqual([{ grammar: 10 }, { grammar: 50 }, { grammar: 60 }, { writing: 70 }]);
  });

  test("can say they are a beginner", async () => {
    await setUp();
    await press("I’m a complete beginner");
    expect(allChecks()).toEqual([expect.objectContaining({ level: "a1", scores: {} })]);
    // Saying so is no exercise.
    expect(useApp.getState().stats.exercisesToday).toBe(0);
    await open("/");
    expect(screen.queryByText(tr("Set up my tutor"))).toBeNull();
  });
});

test("an unknown address is not mistaken for a screen", async () => {
  await open("/nowhere");
  expect(screen.getByText(/Unmatched/)).toBeTruthy();
});
