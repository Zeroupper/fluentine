import { toCardinal, toOrdinal } from "n2words/en-US";
import { teaching } from "./english.teaching";
import type { Language } from "./types";

export const english: Language = {
  name: "English",
  locale: "en-US",
  answers: { simplify: (text) => text.replace(/^(to|an?|the) /, "") },
  numbers: {
    cardinal: toCardinal,
    ordinal: toOrdinal,
    alsoHeardAs: {
      1: ["won"],
      2: ["to", "too"],
      4: ["for"],
      8: ["ate"],
      100: ["a hundred", "hundred"],
      1000: ["a thousand", "thousand"],
    },
    hour: "o'clock",
  },
  endings: "(s|es|d|ed|ing|ly|r|er|st|est)?",
  teaching,
};
