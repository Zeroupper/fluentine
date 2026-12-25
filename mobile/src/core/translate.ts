/** What MyMemory answers. "MT!" is its own machine translation; the rest are
 * sentences of other people that happen to look alike. */
export type MyMemoryReply = {
  responseStatus: number | string;
  responseData?: { translatedText?: string | null } | null;
  matches?: { translation?: string | null; "created-by"?: string }[] | null;
};

/** The translation in a reply, or null if there is none. An unknown word comes
 * back as it was, but so does one that is the same in both languages. */
export function translationIn(reply: MyMemoryReply): string | null {
  if (Number(reply.responseStatus) !== 200) return null;
  const machine = reply.matches?.find((m) => m["created-by"] === "MT!")?.translation;
  const text = (machine ?? reply.responseData?.translatedText ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/^[\s"(–-]+|[\s".!?)]+$/g, "")
    .toLowerCase();
  return text || null;
}

/** A word without the punctuation around it. */
export const wordIn = (token: string) => token.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
