import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RoundResult } from "../../components/round-result";
import { Rule } from "../../components/rule";
import { TaskRunner } from "../../components/task-runner";
import { topics } from "../../core/answers";
import { grammarTasks, type Task } from "../../core/task";
import type { GrammarLesson } from "../../courses";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { finishExercise } from "../../state/exercise";
import { Button } from "../../ui/button";
import { Bottom, Screen } from "../../ui/screen";

const roundSize = 10;

/** The failed questions first, then new ones. */
function nextRound(lesson: GrammarLesson): Task[] {
  const failed = new Set<string>();
  const known = new Set<string>();
  for (const a of useApp.getState().answers) {
    if (a.topic !== topics.grammar + lesson.id) continue;
    if (!a.right) {
      failed.add(a.item);
      known.delete(a.item);
    } else if (a.firstTry) {
      known.add(a.item);
      failed.delete(a.item);
    }
  }
  return grammarTasks(lesson, { failed, known, count: roundSize });
}

type Step = { is: "rule" } | { is: "round"; tasks: Task[] } | { is: "result"; right: number; total: number };

export default function GrammarLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = useApp((s) => s.grammar.find((l) => l.id === id));
  const [step, setStep] = useState<Step>({ is: "rule" });
  if (!lesson) return null;

  const practise = () => setStep({ is: "round", tasks: nextRound(lesson) });
  return (
    <>
      <Stack.Screen options={{ title: lesson.title }} />
      {step.is === "rule" ? (
        <Screen>
          {lesson.sections.map((section) => (
            <Rule key={section.heading} section={section} />
          ))}
          <Bottom>
            <Button label={tr("Practise")} onPress={practise} />
          </Bottom>
        </Screen>
      ) : step.is === "round" ? (
        <TaskRunner
          skill="grammar"
          tasks={step.tasks}
          onDone={(right) => {
            setStep({ is: "result", right: right.length, total: step.tasks.length });
            finishExercise(lesson.id);
          }}
        />
      ) : (
        <Screen>
          <RoundResult right={step.right} total={step.total} />
          <Bottom>
            <Button label={tr("{0} more", roundSize)} onPress={practise} />
            <Button
              kind="outlined"
              label={tr("Read the rule again")}
              onPress={() => setStep({ is: "rule" })}
            />
          </Bottom>
        </Screen>
      )}
    </>
  );
}
