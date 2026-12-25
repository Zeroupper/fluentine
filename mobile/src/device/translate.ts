import { Linking } from "react-native";
import { translationIn } from "../core/translate";
import type { Course } from "../courses";

const code = (language: Course["target"]) => language.locale.split("-")[0];

const timeoutMs = 10_000;
const found = new Map<string, string>();

/** Asks MyMemory, which is free and needs no key. Null if it does not know;
 * throws without internet. */
export async function translate(word: string, { target, known }: Course): Promise<string | null> {
  const query = `q=${encodeURIComponent(word)}&langpair=${code(target)}|${code(known)}`;
  const saved = found.get(query);
  if (saved) return saved;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?${query}`, {
      signal: abort.signal,
    });
    const translation = translationIn(await response.json());
    if (translation) found.set(query, translation);
    return translation;
  } finally {
    clearTimeout(timer);
  }
}

export const openGoogleTranslate = (word: string, { target, known }: Course) =>
  Linking.openURL(
    `https://translate.google.com/?op=translate&sl=${code(target)}&tl=${code(known)}&text=${encodeURIComponent(word)}`,
  );
