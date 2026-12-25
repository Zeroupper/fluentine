import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { markExam, writeExam } from "../ai/exam";
import { ExamPaper } from "../components/exam-paper";
import { ExamResult } from "../components/exam-result";
import { useRequest } from "../components/use-request";
import {
  examResult,
  isRight,
  minimumPercent,
  passAveragePercent,
  passedLevels,
  type Exam,
  type ExamAttempt,
} from "../core/exam";
import { shortDate } from "../core/lesson";
import { levels, type Level } from "../core/level";
import { parseTime, savedExams, saveExam } from "../data/settings";
import { confirm, useConfirmLeave } from "../device/dialogs";
import { stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { Button } from "../ui/button";
import { Card, Divider, Fill, Row } from "../ui/card";
import { Chips, levelOptions } from "../ui/choice";
import { ErrorBox } from "../ui/feedback";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

/** Newest first. Old papers have the level as "A1", and local times. */
const pastExams = () =>
  savedExams(useApp.getState().db)
    .map((paper) => JSON.parse(paper) as ExamAttempt)
    .map((a) => ({
      ...a,
      exam: { ...a.exam, level: a.exam.level.toLowerCase() as Level },
      at: parseTime(a.taken_at) ?? 0,
    }))
    .sort((a, b) => b.at - a.at);

export default function ExamScreen() {
  const [level, setLevel] = useState(() => useApp.getState().level);
  const [exam, setExam] = useState<Exam>();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState<ExamAttempt>();
  const request = useRequest();
  useConfirmLeave(exam !== undefined);
  useEffect(() => stopSpeaking, []);

  const start = () =>
    request.run(
      () => writeExam(level),
      (written) => {
        setAnswers({});
        setExam(written);
      },
    );

  async function submit(paper: Exam) {
    const blank = paper.parts
      .flatMap((p) => p.questions)
      .filter((q) => !answers[q.id]?.trim()).length;
    const sure =
      blank === 0 ||
      (await confirm({
        title: tr("Submit anyway?"),
        message: tr("Unanswered questions: {0}. Blank answers score 0.", blank),
        yes: tr("Submit"),
        no: tr("Back"),
      }));
    if (!sure) return;
    stopSpeaking();
    request.run(
      () => markExam(paper, answers),
      ({ marks, feedback }) => {
        const marked: ExamAttempt = {
          taken_at: new Date().toISOString(),
          exam: paper,
          answers,
          marks,
          feedback,
        };
        setExam(undefined);
        setAttempt(marked);
        saveExam(useApp.getState().db, marked.taken_at, JSON.stringify(marked));
        logMarks(marked);
        finishExercise();
      },
    );
  }

  const title = attempt
    ? tr("Result")
    : exam
      ? tr("{0} exam", exam.level.toUpperCase())
      : tr("Level exam");
  return (
    <>
      <Stack.Screen options={{ title }} />
      {request.busy ? (
        exam ? (
          <Busy
            title={tr("Marking your exam…")}
            about={tr("The AI is checking your answers and explaining the mistakes.")}
          />
        ) : (
          <Busy
            title={tr("Creating your exam…")}
            about={tr("The AI is writing the questions. This can take half a minute.")}
          />
        )
      ) : attempt ? (
        <ExamResult attempt={attempt} onNew={() => setAttempt(undefined)} />
      ) : exam ? (
        <ExamPaper
          exam={exam}
          answers={answers}
          onAnswer={(id, answer) => setAnswers({ ...answers, [id]: answer })}
          error={request.error}
          onSubmit={() => submit(exam)}
        />
      ) : (
        <Setup
          level={level}
          onLevel={setLevel}
          error={request.error}
          onStart={start}
          onOpen={setAttempt}
        />
      )}
    </>
  );
}

function logMarks({ exam, answers, marks }: ExamAttempt) {
  const markOf = new Map(marks.map((m) => [m.id, m]));
  for (const { section, questions } of exam.parts) {
    for (const { id, prompt } of questions) {
      const mark = markOf.get(id);
      if (!mark) continue;
      logAnswer({
        skill: "exam",
        topic: `exam:${section}`,
        question: prompt,
        given: answers[id] ?? "",
        correct: mark.expected,
        note: mark.explanation,
        right: isRight(mark),
        firstTry: true,
      });
    }
  }
}

const Busy = ({ title, about }: { title: string; about: string }) => (
  <View style={{ flex: 1, justifyContent: "center", padding: 32, gap: 16 }}>
    <ActivityIndicator size="large" />
    <Text variant="title" center>
      {title}
    </Text>
    <Text center>{about}</Text>
  </View>
);

type SetupProps = {
  level: Level;
  onLevel: (level: Level) => void;
  error?: string;
  onStart: () => void;
  onOpen: (attempt: ExamAttempt) => void;
};

function Setup({ level, onLevel, error, onStart, onOpen }: SetupProps) {
  const { verdicts } = useTheme();
  const [past] = useState(pastExams);
  const passed = passedLevels(past);
  return (
    <Screen>
      <Text variant="large">
        {tr(
          "Five parts, each on its own screen: 20 grammar, 20 vocabulary, two reading texts, two recordings and two writing tasks. You can move back and forth between screens and submit everything at the end. The AI marks it and explains every mistake.",
        )}
      </Text>
      <Text variant="title">{tr("Level")}</Text>
      <Chips options={levelOptions} selected={[level]} onPress={onLevel} />
      {levels.map((l) => {
        const done = passed.includes(l);
        return (
          <Row key={l} gap={8}>
            <Icon
              name={done ? "verified" : "lock-outline"}
              color={done ? verdicts.correct.text : undefined}
            />
            <Text>
              {done
                ? tr("{0} passed", l.toUpperCase())
                : tr("{0} not passed yet", l.toUpperCase())}
            </Text>
          </Row>
        );
      })}
      <Card style={{ gap: 6 }}>
        <Text variant="title">{tr("To pass")}</Text>
        <Text>{tr("• At least {0}% in every part", minimumPercent)}</Text>
        <Text>{tr("• An average of at least {0}%", passAveragePercent)}</Text>
      </Card>
      {error && <ErrorBox message={error} />}
      <Button icon="play-arrow" label={tr("Start exam")} onPress={onStart} />
      {past.length > 0 && (
        <>
          <Divider />
          <Text variant="title">{tr("Past exams")}</Text>
          <Text>{tr("Open one to see the marked answers.")}</Text>
          {past.map((attempt) => {
            const result = examResult(attempt);
            const tint = verdicts[result.passed ? "correct" : "wrong"];
            return (
              <Pressable
                key={attempt.taken_at}
                accessibilityRole="button"
                onPress={() => onOpen(attempt)}
                style={{ paddingVertical: 10 }}
              >
                <Row>
                  <Icon name={result.passed ? "verified" : "replay"} color={tint.text} />
                  <Fill>
                    <Text>
                      {attempt.exam.level.toUpperCase()} — {result.average}%
                    </Text>
                    <Text variant="small">{shortDate(attempt.at)}</Text>
                  </Fill>
                  <Icon name="chevron-right" />
                </Row>
              </Pressable>
            );
          })}
        </>
      )}
    </Screen>
  );
}
