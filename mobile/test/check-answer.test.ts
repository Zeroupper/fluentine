import { differences } from "../src/core/task";
import { checkAnswer } from "../src/core/check-answer";
import { danish, english, hungarian } from "../src/languages";

const hu = (input: string, ...solutions: string[]) => checkAnswer(input, solutions, hungarian);
const en = (input: string, ...solutions: string[]) => checkAnswer(input, solutions, english);
const da = (input: string, ...solutions: string[]) => checkAnswer(input, solutions, danish);

test("case, spaces, punctuation and articles do not matter", () => {
  expect(hu("  VÍZ. ", "víz")).toBe("correct");
  expect(hu("a  ház", "ház")).toBe("correct");
  expect(hu("az alma", "alma")).toBe("correct");
  expect(en("to eat", "eat")).toBe("correct");
  expect(en("eat", "to eat")).toBe("correct");
  expect(hu("kocsi", "autó", "kocsi")).toBe("correct");
});

test("wrong is wrong", () => {
  expect(hu("kutya", "macska")).toBe("wrong");
  expect(hu("", "víz")).toBe("wrong");
});

test("only the accents missing is almost right", () => {
  expect(hu("kor", "kör")).toBe("almost");
  expect(hu("en", "én")).toBe("almost");
  expect(hu("la\u0301t", "lát")).toBe("correct");
  expect(hu("no\u030b", "nő")).toBe("correct");
});

test("Hungarian: either verb form", () => {
  expect(hu("lát", "látni")).toBe("correct");
  expect(hu("dolgozik", "dolgozni")).toBe("correct");
  expect(hu("mond", "mondani")).toBe("correct");
  expect(hu("lépés", "lépni")).toBe("wrong");
  expect(hu("futni", "úszni")).toBe("wrong");
});

test("Hungarian: any vowel harmony of a case ending", () => {
  expect(hu("ban", "-ban")).toBe("correct");
  expect(hu("-ben", "-ban")).toBe("correct");
  expect(hu("-höz", "-hoz")).toBe("correct");
  expect(hu("kor", "-kor")).toBe("correct");
  expect(hu("-ban", "-ra")).toBe("wrong");
});

test("Danish: the article may be left out, but not be wrong", () => {
  expect(da("hund", "en hund")).toBe("correct");
  expect(da("et hund", "en hund")).toBe("almost");
  expect(da("at spise", "at spise")).toBe("correct");
  expect(da("aeble", "et æble")).toBe("correct");
});

test("one slip is almost right, unless it makes another word", () => {
  const isWord = (text: string) => text === "house";
  expect(checkAnswer("hosue", ["house"], english, isWord)).toBe("almost");
  expect(checkAnswer("house", ["horse"], english, isWord)).toBe("wrong");
  expect(checkAnswer("dgo", ["dog"], english, isWord)).toBe("wrong");
});

test("only the words out of line count as mistakes", () => {
  const { extra, missed } = differences(["I", "go", "home", "yesterday"], ["I", "went", "home"]);
  expect([...extra]).toEqual([1, 3]);
  expect([...missed]).toEqual([1]);
});
