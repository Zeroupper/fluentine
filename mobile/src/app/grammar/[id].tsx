import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RoundResult } from "../../components/round-result";
import { Rule } from "../../components/rule";
import { TaskRunner } from "../../components/task-runner";
import { isLearned, topics } from "../../core/answers";
import type { Task } from "../../core/task";
import { tr } from "../../languages/tr";
import { fixMistakes, useApp } from "../../state/app";
import { finishExercise } from "../../state/exercise";
import { grammarRound } from "../../state/lesson";
import { Button } from "../../ui/button";
import { Bottom, Screen } from "../../ui/screen";

const roundSize = 10;

type Step =
  { is: "rule" } | { is: "round"; tasks: Task[] } | { is: "result"; right: number; total: number };

export default function GrammarLessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = useApp((s) => s.grammar.find((l) => l.id === id));
  const [step, setStep] = useState<Step>({ is: "rule" });
  if (!lesson) return null;

  const practise = () => setStep({ is: "round", tasks: grammarRound(lesson, roundSize) });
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
            const learned = isLearned(right.length, step.tasks.length);
            if (learned) fixMistakes((a) => a.topic === topics.grammar + lesson.id);
            finishExercise(learned ? lesson.id : undefined);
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
