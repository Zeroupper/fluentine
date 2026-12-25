import { toCardinal, toOrdinal } from "n2words/da-DK";
import menus from "./danish.menus.json";
import { teaching } from "./danish.teaching";
import type { Language } from "./types";

export const danish: Language = {
  name: "Danish",
  locale: "da-DK",
  answers: {
    // Without a Danish keyboard, the three letters are written like this.
    simplify: (text) =>
      text.replace(/^at /, "").replace(/ae/g, "æ").replace(/oe/g, "ø").replace(/aa/g, "å"),
    article: /^(en|et|at) /,
  },
  numbers: {
    cardinal: toCardinal,
    ordinal: toOrdinal,
    alsoHeardAs: {
      1: ["en", "én", "ét"],
      100: ["hundrede", "et hundrede"],
      1000: ["tusind", "et tusind"],
    },
  },
  menus,
  teaching,
};
