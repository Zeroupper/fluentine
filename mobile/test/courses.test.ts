import { wordBook } from "../src/core/word-book";
import { levels } from "../src/core/level";
import { courses } from "../src/courses";

describe.each(courses.map((c) => [c.id, c] as const))("%s course", (_, course) => {
  const { vocabulary, grammar, speakingSentences } = course.content();

  test("its language can be taught", () => expect(course.target.teaching).toBeDefined());

  test("words are complete, and their ids unique", () => {
    expect(new Set(vocabulary.map((w) => w.id)).size).toBe(vocabulary.length);
    expect(
      vocabulary.filter((w) => !w.target || !w.known[0] || !levels.includes(w.level)),
    ).toEqual([]);
  });

  test("every level has words, sentences and grammar", () => {
    for (const items of [vocabulary, speakingSentences, grammar]) {
      expect(new Set(items.map((i) => i.level))).toEqual(new Set(levels));
    }
  });

  test("grammar exercises have distinct options and a valid solution", () => {
    expect(new Set(grammar.map((l) => l.id)).size).toBe(grammar.length);
    const broken = grammar.flatMap((l) =>
      l.exercises
        .filter((e) => !e.options[e.correct_index] || new Set(e.options).size < e.options.length)
        .map((e) => `${l.id}: ${e.prompt}`),
    );
    expect(broken).toEqual([]);
  });
});

test("words asked by the same meaning are accepted for each other", () => {
  const word = (id: number, target: string, known: string[]) =>
    ({ id, target, known, level: "a1" }) as const;
  const hot = word(1, "hot", ["forró", "meleg"]);
  const warm = word(2, "warm", ["meleg"]);
  const book = wordBook([hot, warm], courses[0]);
  expect(book.synonyms(hot)).toEqual(["hot"]);
  expect(book.synonyms(warm)).toEqual(["warm", "hot"]);
});
