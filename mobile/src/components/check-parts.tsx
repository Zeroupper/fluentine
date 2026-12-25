import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator } from "react-native";
import { readingExercise } from "../ai/reading";
import { writingPrompt } from "../ai/writing";
import type { Level } from "../core/level";
import { shuffle } from "../core/shuffle";
import type { ChoiceTask } from "../core/task";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { ErrorBox } from "../ui/feedback";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { TaskRunner } from "./task-runner";
import { textTopics } from "./topic-picker";
import { useRequest } from "./use-request";
import { Words } from "./words";
import { WritingTask, writingTopics } from "./writing-task";

type Props = {
  level: Level;
  onMarked: (percent: number) => void;
  /** After it, or to skip it. */
  onNext: () => void;
};

/** Two, so that one unlucky subject does not decide the score. */
const textCount = 2;

/** Short texts with questions about them. */
export function ReadingPart({ level, onMarked, onNext }: Props) {
  async function write() {
    const subjects = shuffle(textTopics).slice(0, textCount);
    const texts = await Promise.all(subjects.map((topic) => readingExercise(topic, level)));
    return texts.flatMap(({ text, questions }) =>
      questions.map(
        (q): ChoiceTask => ({
          kind: "choice",
          topic: "reading",
          item: "",
          passage: text,
          question: q.question,
          options: q.options,
          correctIndex: q.correct_index,
          explanation: q.why[q.correct_index],
          why: q.why,
        }),
      ),
    );
  }
  return (
    <Prepared prepare={write} label={tr("Writing your text…")} onSkip={onNext}>
      {(tasks) => (
        <TaskRunner
          skill="reading"
          tasks={tasks}
          isTest
          onDone={(right) => {
            onMarked(Math.round((right.length / tasks.length) * 100));
            onNext();
          }}
        />
      )}
    </Prepared>
  );
}

/** A few sentences of their own. */
export function WritingPart({ level, onMarked, onNext }: Props) {
  const [topic] = useState(() => shuffle(writingTopics)[0]);
  const task = { topic, level };
  return (
    <Prepared
      prepare={() => writingPrompt(task)}
      label={tr("Writing your task…")}
      onSkip={onNext}
    >
      {(question) => (
        <Screen>
          <Words variant="large">{tr("Write a few sentences. Show what you can do.")}</Words>
          <WritingTask task={task} question={question} test={{ onMarked, onNext }} />
        </Screen>
      )}
    </Prepared>
  );
}

type PreparedProps<T> = {
  prepare: () => Promise<T>;
  label: string;
  onSkip: () => void;
  children: (prepared: T) => ReactNode;
};

/** What the AI has to write first. */
function Prepared<T>({ prepare, label, onSkip, children }: PreparedProps<T>) {
  const [prepared, setPrepared] = useState<{ value: T }>();
  const request = useRequest();
  const start = () => request.run(prepare, (value) => setPrepared({ value }));
  useEffect(() => {
    start();
    // Once, when the part begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (prepared) return children(prepared.value);
  return (
    <Screen>
      {request.error ? (
        <>
          <ErrorBox message={request.error} />
          <Bottom>
            <Button label={tr("Try again")} onPress={start} />
            <Button kind="text" label={tr("Skip this part")} onPress={onSkip} />
          </Bottom>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" />
          <Text center>{label}</Text>
        </>
      )}
    </Screen>
  );
}
