import type { Course, Word } from "../courses";
import type { Language } from "../languages";
import { checkAnswer } from "./check-answer";
import type { Direction } from "./srs";
import type { WordBook } from "./word-book";

/** A word being asked. */
export type Prompt = {
  word: Word;
  question: string;
  answer: string;
  accepted: string[];
  answerLanguage: Language;
};

export function promptFor(
  word: Word,
  direction: Direction,
  { course, book }: { course: Course; book: WordBook },
): Prompt {
  return direction === "toKnown"
    ? {
        word,
        question: word.target,
        answer: word.known.join(", "),
        accepted: word.known,
        answerLanguage: course.known,
      }
    : {
        word,
        question: word.known[0],
        answer: word.target,
        accepted: book.synonyms(word),
        answerLanguage: course.target,
      };
}

/** The right answer in what was heard, if it is there: the whole of it, or its
 * last words, as in "um, dog" or "dog dog". */
export function recognize(heard: string, prompt: Prompt): string | undefined {
  const words = heard.trim().split(/\s+/);
  return words
    .map((_, i) => words.slice(i).join(" "))
    .find((said) => checkAnswer(said, prompt.accepted, prompt.answerLanguage) === "correct");
}
