import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useConfirmLeave } from "../components/confirm";
import { Mascot } from "../components/mascot";
import { RoundResult } from "../components/round-result";
import { TaskEnd } from "../components/task-end";
import { TaskRunner } from "../components/task-runner";
import { useRequest } from "../components/use-request";
import { Words } from "../components/words";
import type { Task } from "../core/task";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { finishLesson, todayLesson, writeLesson, type WrittenLesson } from "../state/today";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";

/** The tutor says what it noticed, explains it, and the tasks follow. Without a
 * key, straight into the tasks. */
export default function Today() {
  const hasKey = useApp((s) => s.hasKey);
  const [tutor, setTutor] = useState<WrittenLesson>();
  const [tasks, setTasks] = useState<Task[] | null>(() => (hasKey ? null : todayLesson()));
  const [result, setResult] = useState<{ right: number; learned: boolean }>();
  const [isReplay, setIsReplay] = useState(false);
  const request = useRequest();
  useConfirmLeave(!!tasks?.length && !result);

  const write = () => request.run(writeLesson, setTutor);
  useEffect(() => {
    if (hasKey) write();
    // Once: the lesson is about how things stood when it was opened.
  }, []);

  const title = <Stack.Screen options={{ title: tr("Your lesson") }} />;
  if (result && tasks) {
    return (
      <Screen scrollKey="result">
        {title}
        <RoundResult right={result.right} total={tasks.length} />
        {tutor && !isReplay && (
          <>
            <Words isKnown variant="heading" center>
              {tutor.title}
            </Words>
            <Words variant="large" center>
              {result.learned
                ? tr("You learned this. It only comes back if it goes wrong again.")
                : tr("Not quite there yet. We’ll practise it again.")}
            </Words>
          </>
        )}
        <TaskEnd
          onAgain={() => {
            setIsReplay(true);
            setResult(undefined);
          }}
        />
      </Screen>
    );
  }
  if (tasks?.length === 0) {
    return (
      <Screen>
        {title}
        <Text center>{tr("No cards to practise with these settings.")}</Text>
        <Bottom>
          <Button label={tr("Back")} onPress={() => router.back()} />
        </Bottom>
      </Screen>
    );
  }
  if (tasks) {
    return (
      <>
        {title}
        <TaskRunner
          skill="lesson"
          tasks={tasks}
          isReplay={isReplay}
          onDone={(right) => {
            const learned = !isReplay && finishLesson(tasks, right, tutor);
            setResult({ right: right.length, learned });
            finishExercise("lesson");
          }}
        />
      </>
    );
  }
  return (
    <Screen>
      {title}
      <View style={{ alignItems: "center" }}>
        <Mascot pose="waving" scarf={false} size={140} playing />
      </View>
      {tutor ? (
        <>
          <Words isKnown variant="large" center>
            {tutor.message}
          </Words>
          <Card style={{ gap: 8 }}>
            <Words isKnown variant="heading">{tutor.title}</Words>
            <Words isKnown variant="large">{tutor.about}</Words>
          </Card>
          <Bottom>
            <Button label={tr("Practise")} onPress={() => setTasks(todayLesson(tutor))} />
          </Bottom>
        </>
      ) : request.error ? (
        <>
          <ErrorBox message={request.error} />
          <Bottom>
            <Button label={tr("Try again")} onPress={write} />
            <Button
              kind="text"
              label={tr("Practise without the tutor")}
              onPress={() => setTasks(todayLesson())}
            />
          </Bottom>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" />
          <Text center>{tr("Your tutor is looking at your answers…")}</Text>
        </>
      )}
    </Screen>
  );
}
