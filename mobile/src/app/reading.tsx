import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { readingExercise, type ReadingExercise } from "../ai/reading";
import { QuestionSet } from "../components/question-set";
import { textTopics, TopicPicker } from "../components/topic-picker";
import { useRequest } from "../components/use-request";
import { showWord, Words } from "../components/words";
import { wordIn, type Place } from "../core/translate";
import { speak, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";

export default function Reading() {
  const level = useApp((s) => s.level);
  const [topic, setTopic] = useState(textTopics[0]);
  const [exercise, setExercise] = useState<ReadingExercise>();
  const request = useRequest();
  useEffect(() => stopSpeaking, []);

  /** The glossary has the meaning it has in this text. */
  function show(place: Place) {
    const word = wordIn(place.tokens[place.index]).toLowerCase();
    showWord(place, exercise?.glossary.find((g) => g.target.toLowerCase() === word)?.known);
  }

  return (
    <Screen scrollKey={exercise?.text}>
      <Stack.Screen options={{ title: tr("Reading") }} />
      {exercise ? (
        <>
          <Words variant="headline">{exercise.title}</Words>
          <Words>{tr("Tap a word to see its translation.")}</Words>
          <Button
            hue="blue"
            icon="volume-up"
            label={tr("Read aloud")}
            onPress={() => speak(exercise.text)}
          />
          <Words size={20} onPress={show} onLongPress={show}>
            {exercise.text}
          </Words>
          <QuestionSet skill="reading" questions={exercise.questions} />
          <Button
            kind="outlined"
            label={tr("New text")}
            onPress={() => {
              stopSpeaking();
              setExercise(undefined);
            }}
          />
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
