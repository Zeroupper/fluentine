import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Modal, Pressable } from "react-native";
import { readingExercise, type ReadingExercise } from "../ai/reading";
import { QuestionSet } from "../components/question-set";
import { textTopics, TopicPicker } from "../components/topic-picker";
import { useRequest } from "../components/use-request";
import { speak, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Row } from "../ui/card";
import { SpeakButton } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

export default function Reading() {
  const level = useApp((s) => s.level);
  const [topic, setTopic] = useState(textTopics[0]);
  const [exercise, setExercise] = useState<ReadingExercise>();
  const [word, setWord] = useState<string>();
  const request = useRequest();
  useEffect(() => stopSpeaking, []);

  return (
    <Screen scrollKey={exercise?.text}>
      <Stack.Screen options={{ title: tr("Reading") }} />
      {exercise ? (
        <>
          <Text variant="headline">{exercise.title}</Text>
          <Text>{tr("Tap a word to see its translation.")}</Text>
          <Button
            kind="tonal"
            icon="volume-up"
            label={tr("Read aloud")}
            onPress={() => speak(exercise.text)}
          />
          <Text size={20}>
            {exercise.text.split(/\s+/).map((token, i) => (
              <Text key={i} size={20} onPress={() => setWord(bare(token))}>
                {token}{" "}
              </Text>
            ))}
          </Text>
          <QuestionSet skill="reading" questions={exercise.questions} />
          <Button
            kind="outlined"
            label={tr("New text")}
            onPress={() => {
              stopSpeaking();
              setExercise(undefined);
            }}
          />
          {word && (
            <WordSheet
              word={word}
              glossary={exercise.glossary}
              onClose={() => setWord(undefined)}
            />
          )}
        </>
      ) : (
        <TopicPicker
          topics={textTopics}
          topic={topic}
          onTopic={setTopic}
          label={tr("Get a text")}
          busyLabel={tr("Writing your text…")}
          request={request}
          onStart={() => request.run(() => readingExercise(topic, level), setExercise)}
        />
      )}
    </Screen>
  );
}

/** Without the punctuation around it. */
const bare = (token: string) => token.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "").toLowerCase();

type SheetProps = {
  word: string;
  glossary: ReadingExercise["glossary"];
  onClose: () => void;
};

/** What a word means, over the text. */
function WordSheet({ word, glossary, onClose }: SheetProps) {
  const theme = useTheme();
  const book = useApp((s) => s.book);
  const meaning =
    glossary.find((g) => g.target.toLowerCase() === word)?.known ??
    book.byTarget(word)?.known.join(", ") ??
    tr("No match found");
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1 }} accessibilityLabel={tr("Back")} onPress={onClose} />
      <Pressable
        onPress={onClose}
        style={{
          padding: 24,
          paddingBottom: 48,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          backgroundColor: theme.card,
          elevation: 16,
        }}
      >
        <Row gap={4}>
          <Text variant="headline" style={{ flexShrink: 1 }}>
            {word}
          </Text>
          <SpeakButton text={word} />
        </Row>
        <Text variant="heading">{meaning}</Text>
      </Pressable>
    </Modal>
  );
}
