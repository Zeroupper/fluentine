import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useConfirmLeave } from "../components/confirm";
import { ReadingPart, WritingPart } from "../components/check-parts";
import { Mascot } from "../components/mascot";
import { TalkSession } from "../components/talk-session";
import { TaskRunner } from "../components/task-runner";
import { Words } from "../components/words";
import type { Skill } from "../core/answers";
import {
  average,
  fittingLevel,
  passPercent,
  placedLevel,
  scoresOf,
  skillChecks,
  type Check,
} from "../core/check";
import { levels, type Level } from "../core/level";
import { levelAfter } from "../core/speaking";
import type { Task } from "../core/task";
import { canListen, micWorks } from "../device/microphone";
import { tr } from "../languages/tr";
import { setLevel, useApp } from "../state/app";
import { checkTasks, saveLevelCheck, saveWeekly } from "../state/checks";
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
  /** The levels before it. */
  passed: Check[];
};

type Part = "reading" | "writing" | "speaking";

/** What the questions showed, and the parts after them. */
type Tested = {
  at: number;
  /** The level that fits each part so far. */
  shown: Level[];
  /** The one it is at comes first. */
  parts: Part[];
};

/** Finds the level: questions from the lowest up, until one is too hard, then a
 * text to read, one to write, and a conversation. */
export default function LevelCheck() {
  const { weekly } = useLocalSearchParams<Params>();
  const { level: current, hasKey } = useApp();
  const [round, setRound] = useState<Round>();
  const [parts, setParts] = useState<Part[]>([]);
  /** Once the questions are done and something follows. */
  const [tested, setTested] = useState<Tested>();
  const [isOver, setIsOver] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  useConfirmLeave(round !== undefined && !isOver);

  async function begin() {
    const canSpeak = await canListen();
    const hasParts = hasKey && !weekly;
    if (hasParts) setParts(["reading", "writing", ...(canSpeak ? (["speaking"] as const) : [])]);
    // The conversation shows how well they speak.
    start(weekly ? current : levels[0], canSpeak && !hasParts, []);
  }

  const start = (level: Level, canSpeak: boolean, passed: Check[]) =>
    setRound({
      level,
      passed,
      tasks: checkTasks(level, canSpeak),
      before: useApp.getState().answers.length,
    });

  /** Kept right away, so that leaving before the end loses nothing. */
  function save(checks: Check[], shown: Level[]) {
    saveLevelCheck(checks);
    setLevel(placedLevel(shown));
    planAgain();
  }

  function savePart(skill: Skill, level: Level, percent: number, fits: Level) {
    if (!tested) return;
    const shown = [...tested.shown, fits];
    save([{ at: tested.at, level, scores: { [skill]: percent } }], shown);
    setTested({ ...tested, shown });
  }

  function nextPart() {
    if (tested?.parts.length === 1) return leave();
    setTested((now) => now && { ...now, parts: now.parts.slice(1) });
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
    const [part] = tested.parts;
    if (part === "speaking") {
      return (
        <>
          {title}
          <TalkSession
            level={current}
            onMarked={({ level, percent }) => {
              savePart("speaking", level, percent, level);
              setIsOver(true);
            }}
            onSkip={leave}
            title={() => tr("Your level: {0}", current.toUpperCase())}
            end={
              <Button label={tr("See my plan for the week")} onPress={() => router.replace("/week")} />
            }
          />
        </>
      );
    }
    const Part = part === "reading" ? ReadingPart : WritingPart;
    return (
      <>
        {title}
        <Part
          level={current}
          onMarked={(percent) =>
            savePart(part, current, percent, fittingLevel({ level: current, percent }))
          }
          onNext={nextPart}
        />
      </>
    );
  }
  if (round) {
    const { level, tasks, before, passed } = round;
    return (
      <>
        {title}
        <TaskRunner
          key={level}
          skill="exam"
          tasks={tasks}
          isTest
          onDone={() => {
            const at = Date.now();
            const scores = scoresOf(useApp.getState().answers.slice(before));
            const rounds = [...passed, { at, level, scores }];
            const percent = average({ scores });
            if (weekly) {
              saveWeekly({ at, level, scores });
              return leave();
            }
            const harder = levelAfter(level);
            if (percent >= passPercent && harder) {
              return start(harder, tasks.some((t) => t.kind === "say"), rounds);
            }
            const shown = [fittingLevel({ level, percent })];
            save(skillChecks(rounds).map((check) => ({ ...check, at })), shown);
            if (parts.length === 0) return leave();
            setTested({ at, shown, parts });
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
          {tr("Let’s see what stuck this week: words, grammar, listening and speaking.")}
        </Words>
      ) : (
        <>
          <Words variant="headline" center>
            {tr("How good are you?")}
          </Words>
          <Words variant="large" center>
            {tr("First words, grammar and sentences to write down. It starts easy and gets harder. If you don’t know something, just say so.")}
          </Words>
          {hasKey && (
            <Words variant="large" center>
              {micWorks()
                ? tr("Then you read, write a few sentences, and we talk out loud for a few minutes.")
                : tr("Then you read and write a few sentences.")}
            </Words>
          )}
          <Words center>
            {tr("Take your time for it: the more you answer, the better I know your level.")}
          </Words>
        </>
      )}
      <Bottom>
        <Button label={tr("Start")} onPress={begin} />
        {!weekly && (
          <Button
            kind="outlined"
            label={tr("I’m a complete beginner")}
            onPress={() => {
              save([{ at: Date.now(), level: levels[0], scores: {} }], [levels[0]]);
              leave();
            }}
          />
        )}
      </Bottom>
    </Screen>
  );
}
