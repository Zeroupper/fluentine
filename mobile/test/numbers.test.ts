import { spellNumbers } from "../src/core/numbers";
import { addHeard, saidRight } from "../src/core/spoken";
import { danish, english, hungarian } from "../src/languages";

test("numbers are heard as words", () => {
  expect(spellNumbers("Jeg er 30 år", danish, "Jeg er tredive år.")).toBe("Jeg er tredive år");
  expect(spellNumbers("i 25 år", danish, "i femogtyve år")).toBe("i femogtyve år");
  expect(spellNumbers("1 bil", danish, "en bil")).toBe("en bil");
  expect(spellNumbers("over 100 år", danish, "mere end hundrede år")).toBe("over hundrede år");
  expect(spellNumbers("I am 23", english, "I am twenty-three.")).toBe("I am twenty-three");
  expect(spellNumbers("at 7:00", english, "at seven o'clock")).toBe("at seven o'clock");
  expect(spellNumbers("my 1st", english, "my first")).toBe("my first");
  expect(spellNumbers("2", hungarian, "két")).toBe("két");
});

test("words that sound like a number", () => {
  expect(spellNumbers("2", english, "to")).toBe("to");
  expect(spellNumbers("4", english, "for")).toBe("for");
  expect(spellNumbers("2", english, "too")).toBe("too");
  expect(spellNumbers("2", english, "two")).toBe("two");
  expect(spellNumbers("4", english, "dog")).toBe("four");
});

test("a pause does not lose the start of a sentence", () => {
  const heard = ["Jeg", "Jeg er", " tredive", " tredive år"].reduce(addHeard, [] as string[]);
  expect(heard).toEqual(["Jeg er", " tredive år"]);
  expect(saidRight(heard.join(" "), "Jeg er tredive år.")).toBe(true);
  expect(["Jeg", "Jeg er tre"].reduce(addHeard, [] as string[])).toEqual(["Jeg er tre"]);
});
