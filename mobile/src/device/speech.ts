import * as Speech from "expo-speech";
import { currentCourse } from "../courses";
import { tr } from "../languages/tr";

/** 1 is the voice's own speed; the default is clear for learners. */
export const speeds = { slow: 0.6, normal: 0.9, fast: 1.2 } as const;

/** Says `text` in the language being learnt, instead of whatever is being said.
 * `onDone` runs once it is over or cannot be said, not when it is stopped. */
export function speak(
  text: string,
  { rate = speeds.normal, onDone }: { rate?: number; onDone?: () => void } = {},
) {
  Speech.stop();
  // Without the region: on Android expo-speech takes "en" but not "en-US", and
  // then uses the voice of the phone's own language.
  const [language] = currentCourse().target.locale.split("-");
  Speech.speak(text, { language, rate, onDone, onError: onDone });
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
