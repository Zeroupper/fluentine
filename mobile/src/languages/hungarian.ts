import { toCardinal, toOrdinal } from "n2words/hu-HU";
import { fold } from "../core/fold";
import type { Language } from "./types";

/** Case endings by vowel harmony, without accents. Only the host word decides
 * which one of a group is used, and a card shows the ending on its own. */
const endings = [
  ["ban", "ben"],
  ["ba", "be"],
  ["bol"],
  ["on", "en", "n"],
  ["ra", "re"],
  ["rol"],
  ["nal", "nel"],
  ["hoz", "hez"],
  ["tol"],
  ["val", "vel"],
  ["nak", "nek"],
  ["ert"],
  ["ig"],
  ["kent"],
  ["kor"],
];
const endingGroup = (text: string) => endings.findIndex((g) => g.includes(fold(text)));

/** Makes the infinitive and the third person equal: látni/lát, dolgozni/dolgozik. */
const stem = (verb: string) => (verb.length > 3 ? verb.replace(/([ae]?ni|ik)$/, "") : verb);

export const hungarian: Language = {
  name: "Hungarian",
  locale: "hu-HU",
  answers: {
    // Case endings are written either way: "-ban" and "ban" are the same.
    simplify: (text) => text.replace(/^(-|az |a )+/, ""),
    alsoRight: (answer, simplified, solution) =>
      stem(answer) === stem(simplified) ||
      // Plain words must keep their accents: kor, kór and kör are three words.
      (solution.trimStart().startsWith("-") &&
        endingGroup(answer) >= 0 &&
        endingGroup(answer) === endingGroup(simplified)),
  },
  numbers: { cardinal: toCardinal, ordinal: toOrdinal, alsoHeardAs: { 2: ["két"] } },
};
