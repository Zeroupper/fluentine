import type { Language } from "../languages";
import { fold } from "./fold";

export type Grade = "correct" | "almost" | "wrong";

const simplify = (text: string, language: Language) =>
  language.answers
    .simplify(
      text
        .toLowerCase()
        .normalize("NFC")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/[.!?,;:]+$/, "")
        .trim(),
    )
    .trim();

/** A word of the deck without its article. */
export const bare = (word: string, language: Language) =>
  language.answers.article ? word.replace(language.answers.article, "") : word;

/** Accents matter, so getting only those wrong is "almost". So is a single slip
 * of the finger, unless `isWord` says it is another word. */
export function checkAnswer(
  input: string,
  solutions: string[],
  language: Language,
  isWord?: (text: string) => boolean,
): Grade {
  const typed = simplify(input, language);
  if (!typed) return "wrong";
  const simplified = solutions.map((s) => simplify(s, language));
  if (simplified.includes(typed)) return "correct";

  const answer = bare(typed, language);
  const accepted = simplified.map((s) => bare(s, language));
  if (accepted.includes(answer)) return typed === answer ? "correct" : "almost";
  if (accepted.some((a, i) => language.answers.alsoRight?.(answer, a, solutions[i]))) {
    return "correct";
  }

  const folded = fold(answer);
  if (accepted.some((a) => fold(a) === folded)) return "almost";
  const slipped = accepted.some((a) => a.length >= 5 && isOneSlip(folded, fold(a)));
  return isWord && !isWord(answer) && slipped ? "almost" : "wrong";
}

/** One letter added, missed, changed or swapped with its neighbour. */
function isOneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
