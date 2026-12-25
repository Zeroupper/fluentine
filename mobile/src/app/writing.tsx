import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";
import { evaluateWriting, writingPrompt, type Evaluation } from "../ai/writing";
import { AnswerCard } from "../components/answer-card";
import { TaskEnd } from "../components/task-end";
import { TopicPicker } from "../components/topic-picker";
import { useRequest } from "../components/use-request";
import { Words } from "../components/words";
import type { Answer } from "../core/answers";
import { stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { Button } from "../ui/button";
import { Card, Row } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { SpeakButton } from "../ui/icon";
import { ProgressRing } from "../ui/progress";
import { Bottom, Screen } from "../ui/screen";
import { Input, Text } from "../ui/text";

const topics = ["Travel", "Food", "Work", "Family", "Hobbies", "Weather", "City"];

export default function Writing() {
  const level = useApp((s) => s.level);
  const [topic, setTopic] = useState(topics[0]);
  const [question, setQuestion] = useState<string>();
  const request = useRequest();
  useEffect(() => stopSpeaking, []);

  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Writing") }} />
      {question ? (
        <WritingTask task={{ topic, level }} question={question} />
      ) : (
        <TopicPicker
          topics={topics}
          topic={topic}
          onTopic={setTopic}
          label={tr("Get a task")}
          busyLabel={tr("Writing your task…")}
          request={request}
          onStart={() => request.run(() => writingPrompt({ topic, level }), setQuestion)}
        />
      )}
    </Screen>
  );
}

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

type TaskProps = {
  task: Parameters<typeof evaluateWriting>[0];
  question: string;
};

function WritingTask({ task, question }: TaskProps) {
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
    if (!checked) finishExercise("writing");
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
          {/* The text stays, to be put right. */}
          <TaskEnd onAgain={() => setResult(undefined)} />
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
        </Bottom>
      )}
    </>
  );
}

function Feedback(props: { evaluation: Evaluation; mistakes: Answer[] }) {
  const { score, is_correct, corrected, explanation } = props.evaluation;
  return (
    <>
      <Row gap={16} style={{ marginTop: 12 }}>
        <ProgressRing value={Math.min(100, Math.max(0, score)) / 100} />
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
