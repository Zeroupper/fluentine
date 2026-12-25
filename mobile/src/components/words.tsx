import * as Haptics from "expo-haptics";
import { useEffect, useState, type ComponentProps } from "react";
import { ActivityIndicator, Text as NativeText } from "react-native";
import { create } from "zustand";
import { wordIn } from "../core/translate";
import { openGoogleTranslate, translate } from "../device/translate";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Row } from "../ui/card";
import { SpeakButton } from "../ui/icon";
import { Sheet } from "../ui/sheet";
import { Text } from "../ui/text";

type Shown = {
  word: string;
  /** Known already, so it is not looked up. */
  meaning?: string;
};

const useShown = create<{ shown?: Shown }>()(() => ({}));

/** Opens the translation of a word over the screen. */
export function showWord(token: string, meaning?: string) {
  const word = wordIn(token);
  if (!word) return;
  Haptics.selectionAsync();
  useShown.setState({ shown: { word, meaning } });
}

type Props = Omit<ComponentProps<typeof Text>, "children" | "onPress" | "onLongPress"> & {
  children: string;
  /** Gets the word that is tapped. */
  onPress?: (token: string) => void;
  onLongPress?: (token: string) => void;
};

/** Text in the language being learnt: hold a word to translate it. What is in
 * brackets is a hint in the known language, like "(worked)". A space belongs to
 * the word before it, so that a finger between two still hits one. */
export const Words = ({ children, onPress, onLongPress = showWord, ...props }: Props) => (
  <Text {...props}>
    {children.split(/(\([^)]*\))|(?<=[\s—–/])/).map((token = "", i) =>
      wordIn(token) && !token.startsWith("(") ? (
        <NativeText
          key={i}
          allowFontScaling={false}
          onPress={onPress && (() => onPress(token))}
          onLongPress={() => onLongPress(token)}
        >
          {token}
        </NativeText>
      ) : (
        token
      ),
    )}
  </Text>
);

/** Shows what `showWord` opens. Once in the app. */
export function WordSheet() {
  const shown = useShown((s) => s.shown);
  if (!shown) return null;
  return (
    <Sheet onClose={() => useShown.setState({ shown: undefined })}>
      <Row gap={4}>
        <Text variant="headline" style={{ flexShrink: 1 }}>
          {shown.word}
        </Text>
        <SpeakButton text={shown.word} />
      </Row>
      <Meaning key={shown.word} {...shown} />
    </Sheet>
  );
}

/** From the deck, or else from the internet. */
function Meaning({ word, meaning }: Shown) {
  const { book, course } = useApp();
  const known = meaning ?? book.byTarget(word)?.known.join(", ");
  const [online, setOnline] = useState<string | null>();

  useEffect(() => {
    if (known) return;
    let gone = false;
    translate(word, course)
      .catch(() => null)
      .then((text) => {
        if (!gone) setOnline(text);
      });
    return () => {
      gone = true;
    };
  }, [known, word, course]);

  const text = known ?? online;
  return (
    <>
      {text ? (
        <Text variant="heading">{text}</Text>
      ) : text === undefined ? (
        <ActivityIndicator style={{ alignSelf: "flex-start" }} />
      ) : (
        <Text>{tr("Could not translate it here.")}</Text>
      )}
      <Button
        kind="outlined"
        icon="g-translate"
        label={tr("Open in Google Translate")}
        onPress={() => openGoogleTranslate(word, course)}
      />
    </>
  );
}
