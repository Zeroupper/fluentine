/** The translation in an answer of Google, like `["van"]`. */
export function translationIn(reply: unknown): string | null {
  const text = Array.isArray(reply) ? reply[0] : null;
  return typeof text === "string" && text !== "" ? text : null;
}

/** A word without the punctuation around it; "A1" is none. */
export const wordIn = (token: string) =>
  /\d/.test(token) ? "" : token.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
