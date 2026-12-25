import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useConfirmLeave } from "../components/confirm";
import { Mascot } from "../components/mascot";
import { TalkSession } from "../components/talk-session";
import { TaskRunner } from "../components/task-runner";
import { Words } from "../components/words";
import { passPercent, placedLevel, scoresOf, type Check } from "../core/check";
import { levels, type Level } from "../core/level";
import { levelAfter } from "../core/speaking";
import type { Task } from "../core/task";
import { canListen, micWorks } from "../device/microphone";
import { tr } from "../languages/tr";
import { setLevel, useApp } from "../state/app";
import { checkTasks, saveCheck } from "../state/checks";
import { finishExercise } from "../state/exercise";
import { planAgain } from "../state/week";
import { Button } from "../ui/button";
import { Bottom, Screen } from "../ui/screen";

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

/** Finds the level: from the lowest up, until one is too hard, and then in a
 * conversation. */
export default function LevelCheck() {
  const { weekly } = useLocalSearchParams<Params>();
  const { level: current, hasKey } = useApp();
  const [round, setRound] = useState<Round>();
  const [canTalk, setCanTalk] = useState(false);
  /** What the questions showed, once the conversation is next. */
  const [tested, setTested] = useState<Check>();
  const [isOver, setIsOver] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  useConfirmLeave(round !== undefined && !isOver);

  async function begin() {
    const canSpeak = await canListen();
    const willTalk = canSpeak && hasKey && !weekly;
    setCanTalk(willTalk);
    // The conversation shows how well they speak.
    start(weekly ? current : levels[0], canSpeak && !willTalk);
  }

  const start = (level: Level, canSpeak: boolean) =>
    setRound({
      level,
      tasks: checkTasks(level, canSpeak),
      before: useApp.getState().answers.length,
    });

  /** Kept right away, so that leaving during the conversation loses nothing. */
  function save(check: Check, level: Level) {
    saveCheck(check);
    if (weekly) return;
    setLevel(level);
    planAgain();
  }

  function leave() {
    setIsOver(true);
    setIsLeaving(true);
  }

  // The streak goes on top of the plan, if this was the first exercise today.
  useEffect(() => {
    if (!isLeaving) return;
    router.replace("/week");
    if (round && !tested) finishExercise("exam");
  }, [isLeaving, round, tested]);

  const title = <Stack.Screen options={{ title: weekly ? tr("Weekly test") : tr("Level check") }} />;
  if (tested) {
    return (
      <>
        {title}
        <TalkSession
          level={placedLevel(tested)}
          onMarked={({ level, percent }) => {
            const spoken = { at: tested.at, level, scores: { speaking: percent } };
            save(spoken, placedLevel(tested, level));
            setIsOver(true);
          }}
          onSkip={leave}
          title={(marks) =>
            tr("Your level: {0}", placedLevel(tested, marks.level).toUpperCase())
          }
          end={<Button label={tr("See my plan for the week")} onPress={() => router.replace("/week")} />}
        />
      </>
    );
  }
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
            if (passed && harder && !weekly) {
              return start(harder, tasks.some((t) => t.kind === "say"));
            }
            const check = { at: Date.now(), level, scores: scoresOf(answers) };
            save(check, placedLevel(check));
            if (!canTalk) return leave();
            setTested(check);
            finishExercise("exam");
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
        <Words variant="large" center>
          {tr("Let’s see what stuck this week: a few words, grammar, listening and speaking.")}
        </Words>
      ) : (
        <>
          <Words variant="headline" center>
            {tr("How good are you?")}
          </Words>
          <Words variant="large" center>
            {tr("First a few questions. They start easy and get harder. If you don’t know something, just say so.")}
          </Words>
          {hasKey && micWorks() && (
            <Words variant="large" center>
              {tr("Then we talk out loud for a few minutes, and you get your level.")}
            </Words>
          )}
        </>
      )}
      <Bottom>
        <Button label={tr("Start")} onPress={begin} />
        {!weekly && (
          <Button
            kind="outlined"
            label={tr("I’m a complete beginner")}
            onPress={() => {
              save({ at: Date.now(), level: levels[0], scores: {} }, levels[0]);
              leave();
            }}
          />
        )}
      </Bottom>
    </Screen>
  );
}
