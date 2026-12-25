import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useConfirmLeave } from "../components/confirm";
import { Mascot } from "../components/mascot";
import { TaskRunner } from "../components/task-runner";
import { passPercent, scoresOf, type Check } from "../core/check";
import { levels, type Level } from "../core/level";
import { levelAfter } from "../core/speaking";
import type { Task } from "../core/task";
import { courses } from "../courses";
import { canListen } from "../device/microphone";
import { tr } from "../languages/tr";
import { setLevel, switchCourse, useApp } from "../state/app";
import { checkTasks, saveCheck } from "../state/checks";
import { finishExercise } from "../state/exercise";
import { planAgain } from "../state/week";
import { Button } from "../ui/button";
import { Chips } from "../ui/choice";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";

type Params = {
  /** Only the current level, as the test of the week. */
  weekly?: string;
};

type Round = {
  level: Level;
  tasks: Task[];
  /** How many answers there were before it. */
  before: number;
};

/** Finds the level: from the lowest up, until one is too hard. */
export default function LevelCheck() {
  const { weekly } = useLocalSearchParams<Params>();
  const { course, level: current } = useApp();
  const [round, setRound] = useState<Round>();
  const [isOver, setIsOver] = useState(false);
  useConfirmLeave(round !== undefined && !isOver);

  async function start(level: Level) {
    const tasks = checkTasks(level, await canListen());
    setRound({ level, tasks, before: useApp.getState().answers.length });
  }

  function finish(level: Level, scores: Check["scores"]) {
    setIsOver(true);
    saveCheck({ at: Date.now(), level, scores });
    if (!weekly) {
      setLevel(level);
      planAgain();
    }
  }

  // The streak goes on top of the plan, if this was the first exercise today.
  useEffect(() => {
    if (!isOver) return;
    router.replace("/week");
    if (round) finishExercise("exam");
  }, [isOver, round]);

  const title = <Stack.Screen options={{ title: weekly ? tr("Weekly test") : tr("Level check") }} />;
  if (round) {
    const { level, tasks, before } = round;
    return (
      <>
        {title}
        <TaskRunner
          key={level}
          skill="exam"
          tasks={tasks}
          isTest
          onDone={(right) => {
            const answers = useApp.getState().answers.slice(before);
            const passed = (right.length / answers.length) * 100 >= passPercent;
            const harder = levelAfter(level);
            if (passed && harder && !weekly) start(harder);
            else finish(level, scoresOf(answers));
          }}
        />
      </>
    );
  }
  return (
    <Screen>
      {title}
      <View style={{ alignItems: "center" }}>
        <Mascot pose="waving" scarf={false} size={150} playing />
      </View>
      {weekly ? (
        <Text variant="large" center>
          {tr("Let’s see what stuck this week: a few words, grammar, listening and speaking.")}
        </Text>
      ) : (
        <>
          <Text variant="headline" center>
            {tr("Hi! I’m your tutor.")}
          </Text>
          <Text variant="large" center>
            {tr("First I want to see how good you are. It starts easy and gets harder. If you don’t know something, just say so.")}
          </Text>
          <Text variant="title">{tr("I want to learn")}</Text>
          <Chips
            options={courses.map((c) => ({ value: c.id, label: `${c.flag} ${c.title}` }))}
            selected={[course.id]}
            onPress={(id) => {
              if (id !== course.id) switchCourse(courses.find((c) => c.id === id)!);
            }}
          />
        </>
      )}
      <Bottom>
        <Button label={tr("Start")} onPress={() => start(weekly ? current : levels[0])} />
        {!weekly && (
          <Button
            kind="outlined"
            label={tr("I’m a complete beginner")}
            onPress={() => finish(levels[0], {})}
          />
        )}
      </Bottom>
    </Screen>
  );
}
