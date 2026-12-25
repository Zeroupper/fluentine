import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { readingExercise, type ReadingExercise } from "../ai/reading";
import { QuestionSet } from "../components/question-set";
import { textTopics, TopicPicker } from "../components/topic-picker";
import { useRequest } from "../components/use-request";
import { Words } from "../components/words";
import { speak, speeds, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Chips } from "../ui/choice";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";

export default function ListeningPractice() {
  const level = useApp((s) => s.level);
  const [topic, setTopic] = useState(textTopics[0]);
  const [exercise, setExercise] = useState<ReadingExercise>();
  const [rate, setRate] = useState<number>(speeds.normal);
  const [shown, setShown] = useState(false);
  const [round, setRound] = useState(0);
  const request = useRequest();
  useEffect(() => stopSpeaking, []);

  function begin(next: ReadingExercise) {
    setShown(false);
    setExercise(next);
    speak(next.text, { rate });
  }

  return (
    <Screen scrollKey={exercise && round}>
      <Stack.Screen options={{ title: tr("Listening") }} />
      {exercise ? (
        <>
          <Words variant="large">{tr("Listen, then answer the questions.")}</Words>
          <Button
            icon="volume-up"
            label={tr("Listen again")}
            onPress={() => speak(exercise.text, { rate })}
          />
          <Chips
            options={[
              { value: speeds.slow, label: tr("Slow") },
              { value: speeds.normal, label: tr("Normal") },
              { value: speeds.fast, label: tr("Fast") },
            ]}
            selected={[rate]}
            onPress={(next) => {
              setRate(next);
              speak(exercise.text, { rate: next });
            }}
          />
          <QuestionSet
            key={round}
            skill="listening"
            questions={exercise.questions}
            isReplay={round > 0}
            onAgain={() => {
              setRound(round + 1);
              begin(exercise);
            }}
          />
          {shown ? (
            <>
              <Words variant="heading">{exercise.title}</Words>
              <Words size={20}>{exercise.text}</Words>
              {exercise.glossary.map(({ target, known }) => (
                <Text key={target}>
                  {target} – {known}
                </Text>
              ))}
            </>
          ) : (
            <Button kind="outlined" label={tr("Show the text")} onPress={() => setShown(true)} />
          )}
        </>
      ) : (
        <TopicPicker
          topics={textTopics}
          topic={topic}
          onTopic={setTopic}
          label={tr("Start listening")}
          busyLabel={tr("Writing your text…")}
          request={request}
          onStart={() => request.run(() => readingExercise(topic, level), begin)}
        />
      )}
    </Screen>
  );
}
