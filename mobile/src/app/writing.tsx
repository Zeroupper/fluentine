import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { writingPrompt } from "../ai/writing";
import { TopicPicker } from "../components/topic-picker";
import { useRequest } from "../components/use-request";
import { WritingTask, writingTopics } from "../components/writing-task";
import { stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Screen } from "../ui/screen";

export default function Writing() {
  const level = useApp((s) => s.level);
  const [topic, setTopic] = useState(writingTopics[0]);
  const [question, setQuestion] = useState<string>();
  const request = useRequest();
  useEffect(() => stopSpeaking, []);

  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Writing") }} />
      {question ? (
        <WritingTask task={{ topic, level }} question={question} />
      ) : (
        <TopicPicker
          topics={writingTopics}
          topic={topic}
          onTopic={setTopic}
          label={tr("Get a task")}
          busyLabel={tr("Writing your task…")}
          request={request}
          onStart={() => request.run(() => writingPrompt({ topic, level }), setQuestion)}
        />
      )}
    </Screen>
  );
}
