import * as Haptics from "expo-haptics";
import { useEffect, useState, type ComponentProps } from "react";
import { ActivityIndicator, Text as NativeText } from "react-native";
import { create } from "zustand";
import {
  isWord,
  phraseOf,
  sentenceAround,
  tokensOf,
  type Place,
} from "../core/translate";
import { openGoogleTranslate, translate, translateKnown } from "../device/translate";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Row } from "../ui/card";
import { SpeakButton } from "../ui/icon";
import { Sheet } from "../ui/sheet";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

type Shown = Place & {
  /** Of the word itself, when known already, so it is not looked up. */
  meaning?: string;
};

const useShown = create<{ shown?: Shown }>()(() => ({}));

/** Opens the translation of a word over the screen, with the sentence it is in. */
export function showWord(place: Place, meaning?: string) {
  if (!isWord(place.tokens[place.index])) return;
  Haptics.selectionAsync();
  useShown.setState({ shown: { ...sentenceAround(place), meaning } });
}

type Props = Omit<ComponentProps<typeof Text>, "children" | "onPress" | "onLongPress"> & {
  children: string;
  /** In the language already known: a held word is translated into the one
   * being learnt. */
  isKnown?: boolean;
  /** Gets the word that is tapped. */
  onPress?: (place: Place) => void;
  onLongPress?: (place: Place) => void;
};

/** Text to hold a word of, to translate it. */
export function Words({ children, isKnown, onPress, onLongPress = showWord, ...props }: Props) {
  const tokens = tokensOf(children, isKnown);
  return (
    <Text {...props}>
      {tokens.map((token, index) =>
        isWord(token) ? (
          <NativeText
            key={index}
            allowFontScaling={false}
            onPress={onPress && (() => onPress({ tokens, index, isKnown }))}
            onLongPress={() => onLongPress({ tokens, index, isKnown })}
          >
            {token}
          </NativeText>
        ) : (
          token
        ),
      )}
    </Text>
  );
}

/** Shows what `showWord` opens. Once in the app. */
export function WordSheet() {
  const shown = useShown((s) => s.shown);
  if (!shown) return null;
  return (
    <Sheet onClose={() => useShown.setState({ shown: undefined })}>
      <Selection {...shown} />
    </Sheet>
  );
}

/** The sentence, starting with the held word selected. Tapping a word outside
 * the selection stretches it that far; one inside starts again from there. */
function Selection({ tokens, index, isKnown, meaning }: Shown) {
  const { primary, onPrimary } = useTheme();
  const { target, known } = useApp((s) => s.course);
  const [[from, to], select] = useState([index, index]);
  const end = tokens.length - 1;
  const phrase = phraseOf(tokens.slice(from, to + 1));
  const pick = (i: number) => select(i < from ? [i, to] : i > to ? [from, i] : [i, i]);
  return (
    <>
      <Row gap={4}>
        <Text variant="headline" style={{ flexShrink: 1 }}>
          {tokens.map((token, i) => (
            <NativeText
              key={i}
              allowFontScaling={false}
              onPress={isWord(token) ? () => pick(i) : undefined}
              style={
                end > 0 && i >= from && i <= to && { backgroundColor: primary, color: onPrimary }
              }
            >
              {token}
            </NativeText>
          ))}
        </Text>
        {!isKnown && <SpeakButton text={phrase} />}
      </Row>
      {isKnown ? (
        <InTarget key={phrase} phrase={phrase} />
      ) : (
        <Meaning
          key={phrase}
          phrase={phrase}
          meaning={from === index && to === index ? meaning : undefined}
        />
      )}
      {tokens.filter(isWord).length > 1 && (
        <>
          <Text variant="small">{tr("Tap more words to translate them together.")}</Text>
          <Button
            label={tr("Whole sentence")}
            disabled={from === 0 && to === end}
            onPress={() => select([0, end])}
          />
        </>
      )}
      <Button
        kind="outlined"
        icon="g-translate"
        label={tr("Open in Google Translate")}
        onPress={() =>
          isKnown
            ? openGoogleTranslate(phrase, known, target)
            : openGoogleTranslate(phrase, target, known)
        }
      />
    </>
  );
}

/** What `ask` finds; null when it finds nothing. */
function useOnline<T>(ask: () => Promise<T | null>) {
  const [found, setFound] = useState<T | null>();
  useEffect(() => {
    let gone = false;
    ask()
      .catch(() => null)
      .then((result) => {
        if (!gone) setFound(result);
      });
    return () => {
      gone = true;
    };
    // Once: another phrase is another component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return found;
}

/** What the tutor says, in the language being learnt. */
function InTarget({ phrase }: { phrase: string }) {
  const course = useApp((s) => s.course);
  const found = useOnline(() => translateKnown(phrase, course));
  return (
    <Row gap={4}>
      <Translation text={found && found.text} />
      {found?.target && <SpeakButton text={found.target} />}
    </Row>
  );
}

/** From the deck, or else from the internet. */
function Meaning({ phrase, meaning }: { phrase: string; meaning?: string }) {
  const { book, course } = useApp();
  const known = meaning ?? book.byTarget(phrase)?.known.join(", ");
  const online = useOnline(async () => known ?? translate(phrase, course.target, course.known));
  return <Translation text={known ?? online} />;
}

/** Not there yet while undefined. */
function Translation({ text }: { text?: string | null }) {
  if (text) return <Text variant="heading" style={{ flexShrink: 1 }}>{text}</Text>;
  if (text === undefined) return <ActivityIndicator style={{ alignSelf: "flex-start" }} />;
  return <Text>{tr("Could not translate it here.")}</Text>;
}
