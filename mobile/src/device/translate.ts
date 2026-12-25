import { Linking } from "react-native";
import { translationIn } from "../core/translate";
import type { Course } from "../courses";

const code = (language: Course["target"]) => language.locale.split("-")[0];

const languages = ({ target, known }: Course, toTarget: boolean) =>
  toTarget ? `sl=${code(known)}&tl=${code(target)}` : `sl=${code(target)}&tl=${code(known)}`;

const timeoutMs = 10_000;
const found = new Map<string, string>();

/** Asks Google the way its dictionary extension for Chrome does: free and without
 * a key, but not an official API, so it may refuse. Throws when it does. */
async function ask(word: string, course: Course, toTarget: boolean): Promise<string | null> {
  const query = `${languages(course, toTarget)}&q=${encodeURIComponent(word)}`;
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

export type Translation = {
  text: string;
  /** The word was in the known language, so this is in the one being learnt. */
  toTarget: boolean;
};

/** Screens mix both languages. Google gives a word back as it is when it is not
 * in the language it was said to be in, and then the other way is tried. `isKnown`
 * is for a word that is sure to be in the known one. */
export async function translate(
  word: string,
  course: Course,
  isKnown?: boolean,
): Promise<Translation | null> {
  if (isKnown) {
    const text = await ask(word, course, true);
    return text ? { text, toTarget: true } : null;
  }
  const same = (text: string | null) => text?.toLowerCase() === word.toLowerCase();
  const known = await ask(word, course, false);
  if (!known) return null;
  const target = same(known) ? await ask(word, course, true) : null;
  return target && !same(target)
    ? { text: target, toTarget: true }
    : { text: known, toTarget: false };
}

export const openGoogleTranslate = (word: string, course: Course, toTarget: boolean) =>
  Linking.openURL(
    `https://translate.google.com/?op=translate&${languages(course, toTarget)}&text=${encodeURIComponent(word)}`,
  );
