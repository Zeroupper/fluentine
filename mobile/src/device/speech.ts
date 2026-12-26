import * as Speech from "expo-speech";
import { Platform } from "react-native";
import { currentCourse } from "../courses";
import { tr } from "../languages/tr";

/** 1 is the voice's own speed; the default is clear for learners. */
export const speeds = { slow: 0.6, normal: 0.9, fast: 1.2 } as const;

/** Every voice of Google's speech engine that works without internet, as in
 * "da-dk-x-kfm-local". Other engines name theirs differently and keep to one. */
let voices: string[] = [];
Speech.getAvailableVoicesAsync().then(
  (all) => (voices = all.map((v) => v.identifier).filter((id) => id.endsWith("-local")).sort()),
  () => {},
);

const voiceOf = new Map<string, string>();

/** Every new sentence gets the next voice and keeps it when it is said again.
 * Single words stay with the usual voice. */
function voiceFor(text: string, locale: string): string | undefined {
  const ours = voices.filter((id) => id.startsWith(`${locale.toLowerCase()}-x-`));
  if (ours.length === 0 || !/\s/.test(text.trim())) return undefined;
  const key = `${locale} ${text}`;
  const voice = voiceOf.get(key) ?? ours[voiceOf.size % ours.length];
  voiceOf.set(key, voice);
  return voice;
}

/** Says `text` in the language being learnt, instead of whatever is being said.
 * `onDone` runs once it is over or cannot be said, not when it is stopped. */
export function speak(
  text: string,
  { rate = speeds.normal, onDone }: { rate?: number; onDone?: () => void } = {},
) {
  Speech.stop();
  // On Android expo-speech takes "en" but not "en-US", and then uses the voice of
  // the phone's own language.
  const { locale } = currentCourse().target;
  const language = Platform.OS === "android" ? locale.split("-")[0] : locale;
  const voice = voiceFor(text, locale);
  Speech.speak(text, { language, ...(voice && { voice }), rate, onDone, onError: onDone });
}

export const stopSpeaking = () => void Speech.stop();

const praises = [
  "Nice job!",
  "Well done!",
  "Amazing!",
  "Great work!",
  "Perfect!",
  "Excellent!",
  "You nailed it!",
  "Fantastic!",
  "Awesome!",
  "Brilliant!",
];

export const praise = () =>
  speak(tr(praises[Math.floor(Math.random() * praises.length)]), { rate: 1 });
