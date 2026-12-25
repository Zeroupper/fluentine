import { useEffect, useState } from "react";
import { View } from "react-native";
import type { Skill } from "../core/answers";
import { checkAnswer, type Grade } from "../core/check-answer";
import { shuffle } from "../core/shuffle";
import { sentenceTiles, type BuildTask, type ChoiceTask, type Task } from "../core/task";
import { praise, speak, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { saveFirstTry } from "../state/cards";
import { Button } from "../ui/button";
import { Fill, Row } from "../ui/card";
import { FeedbackCard } from "../ui/feedback";
import { ProgressBar } from "../ui/progress";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { ChoiceQuestion } from "./choice-question";
import { Correction, SentenceBuilder } from "./sentence-builder";
import { WordFeedback, WordQuestion } from "./word-question";
import { Words } from "./words";

/** What the learner did with a task. */
type Result = { grade: Grade; question: string; given: string; correct: string; note?: string };

type Props = {
  skill: Skill;
  tasks: Task[];
  /** The answers are known, so nothing counts as a first try. */
  isReplay?: boolean;
  /** Gets the ones right first time. */
  onDone: (right: Task[]) => void;
};

/** Asks the tasks one at a time and logs every answer. One that goes wrong
 * comes back once at the end. */
export function TaskRunner({ skill, tasks, isReplay = false, onDone }: Props) {
  const [queue, setQueue] = useState(tasks);
  const [right, setRight] = useState<Task[]>([]);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const task = queue[index];
  const isRepeat = index >= tasks.length;
  const firstTry = !isRepeat && !isReplay;

  useEffect(() => stopSpeaking, []);

  function answer({ grade, note = "", ...given }: Result) {
    const isRight = grade !== "wrong";
    setResult({ grade, ...given });
    if (isRight) {
      if (!isRepeat) setRight([...right, task]);
      if (task.kind === "build") speak(task.sentence);
      else praise();
    } else if (!isRepeat) {
      setQueue([...queue, task]);
    }
    const { topic, item, card } = task;
    if (card && firstTry) saveFirstTry(card, grade);
    logAnswer({ skill, topic, item, note, ...given, right: isRight, firstTry });
  }

  function next() {
    stopSpeaking();
    if (index + 1 === queue.length) return onDone(right);
    setIndex(index + 1);
    setResult(null);
  }

  const props = { result, onAnswer: answer, onNext: next };
  return (
    <Screen
      scrollKey={index}
      top={
        <Row style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <Fill>
            <ProgressBar value={(index + (result ? 1 : 0)) / queue.length} />
          </Fill>
          <Text>
            {index + 1} / {queue.length}
          </Text>
        </Row>
      }
    >
      {isRepeat && <Words variant="label">{tr("Once more")}</Words>}
      {task.kind === "choice" ? (
        <Choice key={index} task={task} {...props} />
      ) : task.kind === "build" ? (
        <Build key={index} task={task} {...props} />
      ) : (
        <WordQuestion
          key={index}
          prompt={task.prompt}
          onSubmit={(given) => {
            const { accepted, answerLanguage, question, answer: correct } = task.prompt;
            const { knows } = useApp.getState().book;
            const grade = checkAnswer(given, accepted, answerLanguage, knows);
            answer({ grade, question, given: given.trim(), correct });
          }}
          feedback={
            result && (
              <WordFeedback
                prompt={task.prompt}
                given={result.given}
                grade={result.grade}
                onNext={next}
              />
            )
          }
        />
      )}
    </Screen>
  );
}

type TaskProps<T> = {
  task: T;
  result: Result | null;
  onAnswer: (result: Result) => void;
  onNext: () => void;
};

function Choice({ task, result, onAnswer, onNext }: TaskProps<ChoiceTask>) {
  const [chosen, setChosen] = useState<number>();
  const { question, options, correctIndex, explanation } = task;
  return (
    <>
      {task.instruction && <Words variant="large">{task.instruction}</Words>}
      <ChoiceQuestion
        question={question}
        options={options}
        correctIndex={correctIndex}
        chosen={chosen}
        onChoose={(i) => {
          setChosen(i);
          onAnswer({
            grade: i === correctIndex ? "correct" : "wrong",
            question,
            given: options[i],
            correct: options[correctIndex],
            note: explanation,
          });
        }}
      />
      {result && (
        <Verdict result={result} onNext={onNext}>
          {chosen !== undefined && chosen !== correctIndex && task.why && (
            <Reason option={options[chosen]} why={task.why[chosen]} />
          )}
          {task.why ? (
            <Reason option={options[correctIndex]} why={explanation} />
          ) : (
            <Text>{explanation}</Text>
          )}
        </Verdict>
      )}
    </>
  );
}

const Reason = ({ option, why }: { option: string; why: string }) => (
  <View>
    <Text weight={900}>{option}</Text>
    <Text>{why}</Text>
  </View>
);

function Build({ task, result, onAnswer, onNext }: TaskProps<BuildTask>) {
  const { sentence, meaning } = task;
  const [tiles] = useState(() => shuffle(sentenceTiles(sentence)));
  const [picked, setPicked] = useState<number[]>([]);
  const target = useApp((s) => s.course.target);

  useEffect(() => {
    if (!meaning) speak(sentence);
  }, [meaning, sentence]);

  function check() {
    const given = picked.map((i) => tiles[i]).join(" ");
    const wanted = sentenceTiles(sentence).join(" ");
    onAnswer({
      grade: given.toLowerCase() === wanted.toLowerCase() ? "correct" : "wrong",
      question: meaning || tr("Listen and build"),
      given,
      correct: sentence,
    });
  }

  return (
    <>
      <Words variant="large">
        {meaning ? tr("Say this in {0}", tr(target.name)) : tr("Listen, then build the sentence")}
      </Words>
      {meaning ? (
        <Text variant="heading">{meaning}</Text>
      ) : (
        <Button
          hue="blue"
          icon="volume-up"
          label={tr("Listen again")}
          onPress={() => speak(sentence)}
        />
      )}
      <SentenceBuilder
        tiles={tiles}
        picked={picked}
        onChange={result ? undefined : setPicked}
        answer={result?.grade === "wrong" ? sentenceTiles(sentence) : undefined}
      />
      {result ? (
        <Verdict result={result} onNext={onNext}>
          <Correction sentence={sentence} built={picked.map((i) => tiles[i])} />
        </Verdict>
      ) : (
        <Bottom>
          <Button label={tr("Check")} disabled={picked.length === 0} onPress={check} />
        </Bottom>
      )}
    </>
  );
}

function Verdict({
  result,
  onNext,
  children,
}: {
  result: Result;
  onNext: () => void;
  children: React.ReactNode;
}) {
  const right = result.grade === "correct";
  return (
    <FeedbackCard
      verdict={right ? "correct" : "wrong"}
      title={right ? tr("Correct!") : tr("Not quite")}
      button={tr("Next")}
      onNext={onNext}
    >
      <View style={{ gap: 10 }}>{children}</View>
    </FeedbackCard>
  );
}
