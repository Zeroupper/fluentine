import type { Answer } from "../src/core/answers";
import { buildSession } from "../src/core/session";
import { applyReview, newState, quality, type ReviewState } from "../src/core/srs";
import { weekday, weekStart } from "../src/core/days";
import {
  isWord,
  phraseOf,
  sentenceAround,
  tokensOf,
  translationIn,
  wordIn,
} from "../src/core/translate";
import { computeStats, streakAndHearts } from "../src/core/stats";
import { answerCard, nextCard, startStudy } from "../src/core/study";
import { findWeakSpots } from "../src/core/weak-spots";
import type { Word } from "../src/courses";

const words: Word[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  target: `w${i + 1}`,
  known: ["x"],
  level: "a1",
}));
const now = new Date(2026, 0, 20, 12).getTime();
const day = (d: number) => new Date(2026, 0, d, 8).getTime();
const due = (id: number, at: number): ReviewState => ({ ...newState(id, "toKnown"), dueAt: at });

describe("spaced repetition", () => {
  test("right answers space a card out: 1, 6, then by its ease", () => {
    let s = newState(1, "toKnown");
    const intervals = [1, 2, 3].map(
      () => (s = applyReview(s, quality.correct, now)).intervalDays,
    );
    expect(intervals).toEqual([1, 6, 17]);
  });

  test("a miss starts over, in ten minutes", () => {
    const known = applyReview(newState(1, "toKnown"), quality.correct, now);
    const s = applyReview(known, quality.wrong, now);
    expect(s).toMatchObject({ repetitions: 0, lapses: 1, dueAt: now + 600_000 });
    expect(s.ease).toBeCloseTo(2.06);
  });
});

describe("session", () => {
  const ids = (states: ReviewState[], size: number) =>
    buildSession({ words, directions: ["toKnown"], states, size, now }).map((c) => c.wordId);

  test("new cards come in order", () => expect(ids([], 5)).toEqual([1, 2, 3, 4, 5]));

  test("due cards come first, oldest first, then new ones", () => {
    expect(ids([due(3, now - 1), due(9, now - 5), due(2, now + 5)], 5)).toEqual([9, 3, 1, 4, 5]);
  });

  test("directions take turns", () => {
    const cards = buildSession({
      words,
      directions: ["toKnown", "toTarget"],
      states: [],
      size: 4,
      now,
    });
    expect(cards.map((c) => c.direction)).toEqual(["toKnown", "toTarget", "toKnown", "toTarget"]);
  });
});

test("a missed card comes back after two others, and only its first try counts", () => {
  const card = (wordId: number) => ({ wordId, direction: "toKnown" as const });
  let s = startStudy([1, 2, 3, 4].map(card));
  s = answerCard(s, "?", "wrong");
  expect(s.firstTry).toBe(true);
  s = nextCard(s);
  expect(s.queue.map((c) => c.wordId)).toEqual([2, 3, 1, 4]);
  for (let i = 0; i < 2; i++) s = nextCard(answerCard(s, "x", "correct"));
  s = answerCard(s, "x", "correct");
  expect(s.firstTry).toBe(false);
  expect(s.resolved.size).toBe(3);
  s = nextCard(answerCard(nextCard(s), "x", "almost"));
  expect(s.queue).toEqual([]);
  expect(s.missed).toEqual([{ card: card(1), answers: ["?"] }]);
});

describe("streak and hearts", () => {
  const run = (active: number[], today: number, learned = 0, learnedOn = 1) => {
    const { streak, hearts } = streakAndHearts(
      active.map(day),
      Array(learned).fill(day(learnedOn)),
      new Date(2026, 0, today, 12).getTime(),
    );
    return [streak, hearts];
  };
  test.each([
    ["a perfect run", run([1, 2, 3], 3), [3, 3]],
    ["today is not charged", run([8, 9], 10), [2, 3]],
    ["a skipped day costs a heart", run([1, 4], 4), [2, 1]],
    ["out of hearts, the streak resets", run([1, 6], 6), [1, 0]],
    ["50 words earn a heart", run([1, 4], 4, 50, 4), [2, 2]],
    ["never more than five", run([1, 2, 5], 5, 500), [3, 3]],
    ["not earned after the fact", run([1, 8], 8, 500), [1, 0]],
    ["nothing done", run([], 20), [0, 3]],
  ])("%s", (_, actual, expected) => expect(actual).toEqual(expected));
});

test("learned after one right answer, mastered after three", () => {
  const stats = computeStats(
    {
      words,
      states: [due(1, now - 1), due(2, now + 1)],
      correct: [
        { wordId: 1, count: 3, firstAt: day(1) },
        { wordId: 2, count: 1, firstAt: day(1) },
      ],
      reviewTimes: [day(19), day(20)],
      exerciseTimes: [],
    },
    now,
  );
  expect(stats).toMatchObject({ learned: 2, mastered: 1, due: 1, reviewsToday: 1, streak: 0 });
});

describe("weak spots", () => {
  const answer = (topic: string, d: number, right: boolean): Answer => ({
    skill: "words",
    topic,
    item: "",
    question: "",
    given: "",
    correct: "",
    note: "",
    right,
    firstTry: true,
    at: day(d),
  });

  test("what went wrong most, or was known before, comes first", () => {
    const spots = findWeakSpots(
      [
        answer("word:1:en_hu", 18, false),
        answer("word:2:en_hu", 15, true),
        answer("word:2:en_hu", 17, false),
        answer("word:2:en_hu", 18, false),
        answer("word:3:en_hu", 18, false),
        answer("word:3:en_hu", 19, true),
        answer("word:4:en_hu", 1, false),
      ],
      now,
    );
    expect(spots.map((s) => [s.topic, s.badDays, s.knownOn !== null])).toEqual([
      ["word:2:en_hu", 2, true],
      ["word:1:en_hu", 1, false],
    ]);
  });
});

test("a week runs from Monday to Sunday", () => {
  const monday = new Date(2026, 11, 21).getTime();
  const sunday = new Date(2026, 11, 27, 23, 59).getTime();
  expect([weekday(monday), weekday(sunday)]).toEqual([0, 6]);
  expect([weekStart(monday), weekStart(sunday)]).toEqual([monday, monday]);
});

test("words held together are translated as they are written, within their sentence", () => {
  const tokens = tokensOf("Hi, Dad! I am 30. We (walk) walked  home on d. 5. maj, right? Yes. My teacher is Mr. Johnson. ___ taught him.");
  const around = (word: string) => {
    const place = sentenceAround({ tokens, index: tokens.findIndex((t) => t.startsWith(word)) });
    expect(place.tokens[place.index].startsWith(word)).toBe(true);
    return phraseOf(place.tokens);
  };
  expect(["Dad", "am", "home", "Yes", "Johnson", "taught"].map(around)).toEqual([
    "Hi, Dad!",
    "I am 30.",
    "We walked home on d. 5. maj, right?",
    "Yes",
    "My teacher is Mr. Johnson.",
    "___ taught him.",
  ]);
});

test("brackets are no hint in what the tutor says", () => {
  const tokens = tokensOf("Szép (the dog) volt.", true);
  expect(tokens.filter(isWord).map(wordIn)).toEqual(["Szép", "the", "dog", "volt"]);
  expect(phraseOf(tokens)).toBe("Szép (the dog) volt.");
});

test("a held word is translated without its punctuation", () => {
  expect(translationIn(["van"])).toBe("van");
  expect([[], [""], [["van"]], { error: 429 }, null].map(translationIn)).toEqual(Array(5).fill(null));
  expect(["“Hello,”", "it's", "___"].map(wordIn)).toEqual(["Hello", "it's", ""]);
});
