import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { openGoogleTranslate, translate, type Translation } from "../device/translate";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { useShownWord, type ShownWord } from "../state/shown-word";
import { Button } from "../ui/button";
import { Row } from "../ui/card";
import { SpeakButton } from "../ui/icon";
import { Sheet } from "../ui/sheet";
import { Text } from "../ui/text";

/** Shows the word that is held. Once in the app. */
export function WordSheet() {
  const shown = useShownWord((s) => s.shown);
  if (!shown) return null;
  return (
    <Sheet onClose={() => useShownWord.setState({ shown: undefined })}>
      <Meaning key={`${shown.word}:${shown.isKnown}`} {...shown} />
    </Sheet>
  );
}

/** From the deck, or else from the internet. */
function Meaning({ word, meaning, isKnown }: ShownWord) {
  const { book, course } = useApp();
  const inDeck = isKnown ? undefined : (meaning ?? book.byTarget(word)?.known.join(", "));
  const [online, setOnline] = useState<Translation | null>();

  useEffect(() => {
    if (inDeck) return;
    let gone = false;
    translate(word, course, isKnown)
      .catch(() => null)
      .then((translation) => {
        if (!gone) setOnline(translation);
      });
    return () => {
      gone = true;
    };
  }, [inDeck, word, course, isKnown]);

  const text = inDeck ?? (online && online.text);
  const toTarget = isKnown || (!inDeck && !!online?.toTarget);
  return (
    <>
      <Row gap={4}>
        <Text variant="headline" known={toTarget} style={{ flexShrink: 1 }}>
          {word}
        </Text>
        {!toTarget && <SpeakButton text={word} />}
      </Row>
      {text ? (
        <Row gap={4}>
          <Text variant="heading" known={!toTarget} style={{ flexShrink: 1 }}>
            {text}
          </Text>
          {toTarget && <SpeakButton text={text} />}
        </Row>
      ) : text === undefined ? (
        <ActivityIndicator style={{ alignSelf: "flex-start" }} />
      ) : (
        <Text>{tr("Could not translate it here.")}</Text>
      )}
      <Button
        kind="outlined"
        icon="g-translate"
        label={tr("Open in Google Translate")}
        onPress={() => openGoogleTranslate(word, course, toTarget)}
      />
    </>
  );
}
