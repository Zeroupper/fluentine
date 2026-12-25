import { teaching } from "./english.teaching";
import type { Language } from "./types";

export const english: Language = {
  name: "English",
  locale: "en-US",
  answers: { simplify: (text) => text.replace(/^(to|an?|the) /, "") },
  endings: "(s|es|d|ed|ing|ly|r|er|st|est)?",
  teaching,
};
