import * as Haptics from "expo-haptics";
import { create } from "zustand";
import { wordIn } from "../core/translate";

export type ShownWord = {
  word: string;
  /** Known already, so it is not looked up. */
  meaning?: string;
  /** In the known language, so it is translated the other way. */
  isKnown?: boolean;
};

export const useShownWord = create<{ shown?: ShownWord }>()(() => ({}));

/** Opens the translation of a word over the screen. False without a word. */
export function showWord(token: string, more?: Omit<ShownWord, "word">): boolean {
  const word = wordIn(token);
  if (!word) return false;
  Haptics.selectionAsync();
  useShownWord.setState({ shown: { word, ...more } });
  return true;
}

let touched = "";
let touchedIsKnown = false;

/** Every word says when a finger lands on it; every touch starts with none. */
export const touchWord = (token: string, isKnown = false) => {
  touched = token;
  touchedIsKnown = isKnown;
};
export const touchedWord = () => touched;
export const showTouchedWord = () => showWord(touched, { isKnown: touchedIsKnown });
