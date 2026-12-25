import { useState } from "react";
import { Keyboard } from "react-native";
import { evaluateWriting, type Evaluation } from "../ai/writing";
import type { Answer } from "../core/answers";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { Button } from "../ui/button";
import { Card, Row } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { SpeakButton } from "../ui/icon";
import { ProgressRing } from "../ui/progress";
import { Bottom } from "../ui/screen";
import { Input, Text } from "../ui/text";
import { AnswerCard } from "./answer-card";
import { TaskEnd } from "./task-end";
import { useRequest } from "./use-request";
import { Words } from "./words";

export const writingTopics = ["Travel", "Food", "Work", "Family", "Hobbies", "Weather", "City"];

type Mistake = Pick<Answer, "given" | "correct" | "note">;

function mistakesIn(text: string, e: Evaluation): Mistake[] {
  if (e.errors.length === 0 && !e.is_correct) {
    return [{ given: text, correct: e.corrected, note: e.explanation }];
  }
  return e.errors.map((x) => ({
    given: x.original,
    correct: x.corrected,
    note: x.explanation,
  }));
}

const percentOf = ({ score }: Evaluation) => Math.min(100, Math.max(0, score));

type TaskProps = {
  task: Parameters<typeof evaluateWriting>[0];
  question: string;
  /** As a part of a test: it goes on afterwards, instead of offering another try. */
  test?: { onMarked: (percent: number) => void; onNext: () => void };
};

/** One question, answered in writing and corrected. */
export function WritingTask({ task, question, test }: TaskProps) {
  const language = tr(useApp((s) => s.course).target.name);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ evaluation: Evaluation; mistakes: Answer[] }>();
  const [checked, setChecked] = useState(false);
  const request = useRequest();

  function check() {
    const written = text.trim();
    Keyboard.dismiss();
    request.run(
      () => evaluateWriting(task, question, written),
      (evaluation) => show(written, evaluation),
    );
  }

  function show(written: string, evaluation: Evaluation) {
    const right = { given: written, correct: evaluation.corrected, note: "" };
    const found = mistakesIn(written, evaluation);
    const answers = (found.length > 0 ? found : [right]).map((a, i) => ({
      ...a,
      skill: "writing" as const,
      topic: "writing",
      item: "",
      question,
      right: found.length === 0,
      // One text is one try, however many mistakes are in it.
      firstTry: i === 0 && !checked,
      at: Date.now(),
    }));
    answers.forEach(logAnswer);
    setResult({ evaluation, mistakes: answers.filter((a) => !a.right) });
    if (test) test.onMarked(percentOf(evaluation));
    else if (!checked) finishExercise("writing");
    setChecked(true);
  }

  return (
    <>
      <Card>
        <Row>
          <Words variant="heading" style={{ flex: 1 }}>
            {question}
          </Words>
          <SpeakButton text={question} />
        </Row>
      </Card>
      <Input
        multiline
        value={text}
        editable={!result}
        onChangeText={setText}
        placeholder={tr("Write your answer in {0}", language)}
        style={{ minHeight: 120, textAlignVertical: "top" }}
      />
      {result ? (
        <>
          <Feedback {...result} />
          {test ? (
            <Bottom>
              <Button label={tr("Next")} onPress={test.onNext} />
            </Bottom>
          ) : (
            // The text stays, to be put right.
            <TaskEnd onAgain={() => setResult(undefined)} />
          )}
        </>
      ) : (
        <Bottom>
          {request.error && <ErrorBox message={request.error} />}
          <Button
            label={request.busy ? tr("Checking…") : tr("Check my writing")}
            busy={request.busy}
            disabled={text.trim() === ""}
            onPress={check}
          />
          {test && !request.busy && (
            <Button kind="text" label={tr("Skip this part")} onPress={test.onNext} />
          )}
        </Bottom>
      )}
    </>
  );
}

function Feedback(props: { evaluation: Evaluation; mistakes: Answer[] }) {
  const { is_correct, corrected, explanation } = props.evaluation;
  return (
    <>
      <Row gap={16} style={{ marginTop: 12 }}>
        <ProgressRing value={percentOf(props.evaluation) / 100} />
        <Text variant="headline" style={{ flex: 1 }}>
          {is_correct ? tr("Correct!") : tr("Needs work")}
        </Text>
      </Row>
      <Card>
        <Text variant="small">{tr("Corrected")}</Text>
        <Row>
          <Words variant="title" style={{ flex: 1 }}>
            {corrected}
          </Words>
          <SpeakButton text={corrected} />
        </Row>
      </Card>
      {props.mistakes.map((m, i) => (
        <AnswerCard key={i} answer={m} note={m.note} />
      ))}
      {explanation !== "" && <Words isKnown variant="large">{explanation}</Words>}
    </>
  );
}
