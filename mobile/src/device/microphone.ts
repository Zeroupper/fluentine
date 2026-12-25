import { ExpoSpeechRecognitionModule as recognizer } from "expo-speech-recognition";

/** Asks for the permission the first time. False when speech cannot be
 * recognized on this device. */
export async function canListen(): Promise<boolean> {
  if (!recognizer.isRecognitionAvailable()) return false;
  return (await recognizer.requestPermissionsAsync()).granted;
}

type Handlers = {
  /** Every guess at what was said so far, the best first. */
  onHeard: (guesses: string[]) => void;
  /** The microphone is off. `error` is set when that is not the speaker's
   * doing. */
  onEnd: (error?: string) => void;
};

/** Silence that ends a round; shorter ones are a learner looking for a word. */
const pauseMs = 2500;

/** Listens until the speaker falls silent. */
export function listen(locale: string, { onHeard, onEnd }: Handlers) {
  let started = false;
  let error: string | undefined;
  const subscriptions = [
    recognizer.addListener("start", () => (started = true)),
    recognizer.addListener("result", (e) => {
      const guesses = e.results.map((r) => r.transcript).filter(Boolean);
      if (guesses.length > 0) onHeard(guesses);
    }),
    recognizer.addListener("error", (e) => {
      // Saying nothing is not a fault, and "aborted" is the previous round.
      if (!["no-speech", "speech-timeout", "aborted"].includes(e.error)) error = e.error;
    }),
    recognizer.addListener("end", () => {
      // Without a start it is the end of the previous round.
      if (!started && !error) return;
      release();
      onEnd(error);
    }),
  ];
  const release = () => subscriptions.forEach((s) => s.remove());
  recognizer.start({
    lang: locale,
    interimResults: true,
    maxAlternatives: 5,
    androidIntentOptions: {
      EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: pauseMs,
      EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: pauseMs,
    },
  });
  return {
    /** Ends early, keeping what was said. */
    stop: () => recognizer.stop(),
    /** Ends without another word to the handlers. */
    cancel: () => {
      release();
      recognizer.abort();
    },
  };
}

export type Listening = ReturnType<typeof listen>;
