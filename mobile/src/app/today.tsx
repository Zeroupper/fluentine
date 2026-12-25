import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { tutorLesson, type TutorLesson } from "../ai/tutor";
import { useConfirmLeave } from "../components/confirm";
import { Mascot } from "../components/mascot";
import { RoundResult } from "../components/round-result";
import { TaskRunner } from "../components/task-runner";
import { useRequest } from "../components/use-request";
import { studentRecord } from "../core/record";
import type { Task } from "../core/task";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { mistakeToShow, saveLesson, todayLesson } from "../state/today";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";

/** The tutor says what it noticed, explains it, and the tasks follow. Without a
 * key, straight into the tasks. */
export default function Today() {
  const hasKey = useApp((s) => s.hasKey);
  const [tutor, setTutor] = useState<TutorLesson>();
  const [tasks, setTasks] = useState<Task[] | null>(() => (hasKey ? null : todayLesson().tasks));
  const [right, setRight] = useState<number>();
  const [startedAt] = useState(Date.now);
  const request = useRequest();
  useConfirmLeave(!!tasks?.length && right === undefined);

  const write = () => {
    const { answers, level } = useApp.getState();
    const record = studentRecord(answers, level, Date.now(), mistakeToShow());
    request.run(() => tutorLesson(record), setTutor);
  };
  useEffect(() => {
    if (hasKey) write();
    // Once: the lesson is about how things stood when it was opened.
  }, []);

  const title = <Stack.Screen options={{ title: tr("Your lesson") }} />;
  if (right !== undefined && tasks) {
    return (
      <Screen scrollKey="result">
        {title}
        <RoundResult right={right} total={tasks.length} />
        <Bottom>
          <Button label={tr("Continue")} onPress={() => router.back()} />
        </Bottom>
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
          onDone={(done) => {
            const title = tutor?.title;
            const score = { right: done.length, total: tasks.length, title };
            saveLesson({ startedAt, endedAt: Date.now(), ...score });
            setRight(done.length);
            finishExercise();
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
          <Text variant="large" center>
            {tutor.message}
          </Text>
          <Card style={{ gap: 8 }}>
            <Text variant="heading">{tutor.title}</Text>
            <Text variant="large">{tutor.about}</Text>
          </Card>
          <Bottom>
            <Button label={tr("Practise")} onPress={() => setTasks(todayLesson(tutor).tasks)} />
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
              onPress={() => setTasks(todayLesson().tasks)}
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
