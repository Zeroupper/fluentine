/** The translation in an answer of Google, like `["van"]`. */
export function translationIn(reply: unknown): string | null {
  const text = Array.isArray(reply) ? reply[0] : null;
  return typeof text === "string" && text !== "" ? text : null;
}

/** A word without the punctuation around it. */
export const wordIn = (token: string) => token.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");

/** A word in the text around it. */
export type Place = {
  tokens: string[];
  index: number;
  /** In the language already known, like what the tutor says. */
  isKnown?: boolean;
};

/** The words of a text and what is between them. A space belongs to the word
 * before it, so that a finger between two still hits one. What is in brackets
 * is a hint in the known language, like "(worked)", unless all of it is. */
export const tokensOf = (text: string, isKnown = false) =>
  text.split(isKnown ? /(?<=[\s—–/(])/ : /(\([^)]*\))|(?<=[\s—–/])/).filter((token) => token);

const isHint = (token: string) => token.startsWith("(") && token !== "(";

export const isWord = (token: string) => !isHint(token) && wordIn(token) !== "";

/** Their full stop does not end a sentence, though a name often follows. */
const abbreviation = /^["“‘(]?(mr|mrs|ms|dr|st|hr|frk|nr|kl|ca|f\.eks|bl\.a)\.\s$/i;

/** Only the sentence that the word is in. */
export function sentenceAround({ tokens, index, isKnown }: Place): Place {
  const starts = (i: number) =>
    i === 0 ||
    tokens[i - 1].endsWith("\n") ||
    (/[.!?…]["”’)]*\s$/.test(tokens[i - 1]) &&
      !abbreviation.test(tokens[i - 1]) &&
      /^["“‘]?(\p{Lu}|_)/u.test(tokens[i]));
  let from = index;
  while (!starts(from)) from--;
  let to = index + 1;
  while (to < tokens.length && !starts(to)) to++;
  return { tokens: tokens.slice(from, to), index: index - from, isKnown };
}

/** What to translate: a single word without its punctuation, more as written. */
export function phraseOf(tokens: string[]): string {
  if (tokens.length === 1) return wordIn(tokens[0]);
  const text = tokens.filter((token) => !isHint(token)).join("");
  return text.replace(/\s+/g, " ").trim();
}
