import { Linking } from "react-native";
import { translationIn } from "../core/translate";
import type { Course } from "../courses";

const code = (language: Course["target"]) => language.locale.split("-")[0];

const timeoutMs = 10_000;
const found = new Map<string, string>();

/** Asks Google the way its dictionary extension for Chrome does: free and without
 * a key, but not an official API, so it may refuse. Throws when it does. */
export async function translate(word: string, { target, known }: Course): Promise<string | null> {
  const query = `sl=${code(target)}&tl=${code(known)}&q=${encodeURIComponent(word)}`;
  const saved = found.get(query);
  if (saved) return saved;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const response = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&${query}`,
      { signal: abort.signal },
    );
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
