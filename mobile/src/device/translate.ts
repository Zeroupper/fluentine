import { Linking } from "react-native";
import { translationIn } from "../core/translate";
import type { Course } from "../courses";
import type { Language } from "../languages";

const code = (language: Language) => language.locale.split("-")[0];

const timeoutMs = 10_000;
const found = new Map<string, string>();

/** Asks Google the way its dictionary extension for Chrome does: free and without
 * a key, but not an official API, so it may refuse. Throws when it does. */
export async function translate(
  text: string,
  from: Language,
  to: Language,
): Promise<string | null> {
  const query = `sl=${code(from)}&tl=${code(to)}&q=${encodeURIComponent(text)}`;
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

/** Of text in the known language. The tutor also quotes the one being learnt:
 * that comes back unchanged, and is translated the other way. `target` is the
 * side to say out loud. */
export async function translateKnown(text: string, { target, known }: Course) {
  const translation = await translate(text, known, target);
  return translation?.toLowerCase() === text.toLowerCase()
    ? { text: await translate(text, target, known), target: text }
    : { text: translation, target: translation };
}

export const openGoogleTranslate = (text: string, from: Language, to: Language) =>
  Linking.openURL(
    `https://translate.google.com/?op=translate&sl=${code(from)}&tl=${code(to)}&text=${encodeURIComponent(text)}`,
  );
