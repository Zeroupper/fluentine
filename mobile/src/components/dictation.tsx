import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Keyboard, Pressable, View } from "react-native";
import { canListen, listen, type Listening } from "../device/microphone";
import { tr } from "../languages/tr";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

/** The engine gives up after a few silent seconds, while the learner may still
 * be thinking. */
const silentRestarts = 5;

export type Dictation = { start: () => void; cancel: () => void };

type Props = {
  ref: Ref<Dictation>;
  locale: string;
  /** Whether to start by itself, asked once it can. */
  isAuto: () => boolean;
  onAutoChange: (auto: boolean) => void;
  /** Every guess at what was said so far, the best first. */
  onHeard: (guesses: string[]) => void;
  /** The learner has to type: no speech recognition, or it is not wanted. */
  onUnavailable: () => void;
};

/** A microphone button. Renders nothing when speech cannot be recognized. */
export function DictationButton(props: Props) {
  const { ref, locale, isAuto, onAutoChange, onHeard, onUnavailable } = props;
  const theme = useTheme();
  const [available, setAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const round = useRef<Listening>(null);
  const heard = useRef(false);

  function start(restarts = silentRestarts) {
    round.current?.cancel();
    heard.current = false;
    setListening(true);
    round.current = listen(locale, {
      onHeard: (guesses) => {
        heard.current = true;
        onHeard(guesses);
      },
      onEnd: (error) => {
        round.current = null;
        if (!heard.current && !error && restarts > 0) start(restarts - 1);
        else setListening(false);
      },
    });
  }

  function cancel() {
    round.current?.cancel();
    round.current = null;
    setListening(false);
  }

  function toggle() {
    if (!listening) {
      Keyboard.dismiss();
      onAutoChange(true);
      start();
    } else if (heard.current) {
      round.current?.stop();
    } else {
      // Stopped before a word was said: the learner would rather type.
      onAutoChange(false);
      cancel();
    }
  }

  useImperativeHandle(ref, () => ({ start: () => available && start(), cancel }));

  useEffect(() => {
    let gone = false;
    canListen().then((can) => {
      if (gone) return;
      setAvailable(can);
      if (can && isAuto()) start();
      else onUnavailable();
    });
    return () => {
      gone = true;
      round.current?.cancel();
    };
    // Once per word: the button is built again for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!available) return null;
  return (
    <View style={{ alignItems: "center", gap: 8, marginTop: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={listening ? tr("Stop") : tr("Speak")}
        onPress={toggle}
        style={{
          padding: 20,
          borderRadius: 42,
          backgroundColor: listening ? theme.error : theme.primaryContainer,
        }}
      >
        <Icon
          name={listening ? "mic" : "mic-none"}
          size={44}
          color={listening ? theme.onError : theme.onPrimaryContainer}
        />
      </Pressable>
      <Text>{listening ? tr("Listening… say it") : tr("Tap to say it")}</Text>
    </View>
  );
}
