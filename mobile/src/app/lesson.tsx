import { Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { patternLesson, type PatternLesson } from "../ai/pattern-lesson";
import { AnswerCard } from "../components/answer-card";
import { RoundResult } from "../components/round-result";
import { Rule } from "../components/rule";
import { skillHues, skillIcons } from "../components/skills";
import { TaskEnd } from "../components/task-end";
import { TaskRunner } from "../components/task-runner";
import { useRequest } from "../components/use-request";
import { Words } from "../components/words";
import { isLearned, taskId } from "../core/answers";
import type { LessonPart } from "../core/lesson";
import type { Task } from "../core/task";
import { tr } from "../languages/tr";
import { fixMistakes } from "../state/app";
import { finishExercise } from "../state/exercise";
import { personalLesson } from "../state/lesson";
import { Button } from "../ui/button";
import { Card, Fill, Row } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Icon, IconBadge } from "../ui/icon";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";

const maxExamples = 3;

/** The personal lesson: what it is about, then each part explained and
 * practised, then what still needs work. */
export default function Lesson() {
  // Fixed at the start: practising changes what the next one is about.
  const [parts] = useState(personalLesson);
  const [index, setIndex] = useState<number | null>(null);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [results, setResults] = useState<{ part: LessonPart; right: number; total: number }[]>([]);
  const [isReplay, setIsReplay] = useState(false);
  const [pattern, setPattern] = useState<PatternLesson>();
  const request = useRequest();

  const writePattern = (part: LessonPart) =>
    request.run(() => patternLesson(part.points.map((p) => p.miss)), setPattern);

  function start() {
    // Written while the learner is busy with the first parts.
    const unwritten = parts.find((p) => p.tasks.length === 0);
    if (unwritten) writePattern(unwritten);
    setIndex(0);
  }

  function nextPart(done = results) {
    const next = (index ?? 0) + 1;
    setResults(done);
    setTasks(null);
    setIndex(next);
    if (next === parts.length && done.length > 0) finishExercise("lesson");
  }

  function again() {
    setIsReplay(true);
    setResults([]);
    setIndex(0);
  }

  const part = index === null ? undefined : parts[index];
  const title = (
    <Stack.Screen
      options={{ title: index === parts.length ? tr("Well done!") : tr("Your lesson") }}
    />
  );

  if (part && tasks) {
    return (
      <>
        {title}
        <TaskRunner
          key={index}
          skill="lesson"
          tasks={tasks}
          isReplay={isReplay}
          onDone={(right) => {
            // Below that, it is still there for the next lesson.
            if (!isReplay && isLearned(right.length, tasks.length)) {
              if (part.tasks.length === 0) {
                const taught = new Set(pattern?.examples.map((i) => taskId(part.points[i].miss)));
                fixMistakes((a) => taught.has(taskId(a)));
              }
              if (part.skill === "grammar") fixMistakes((a) => a.topic === tasks[0].topic);
            }
            nextPart([...results, { part, right: right.length, total: tasks.length }]);
          }}
        />
      </>
    );
  }
  if (part) {
    return (
      <Screen scrollKey={index ?? undefined}>
        {title}
        <Text variant="small">{tr("Part {0} of {1}", index! + 1, parts.length)}</Text>
        <Text variant="headline">{part.title}</Text>
        {part.tasks.length > 0 ? (
          <PartOpening part={part} onPractise={() => setTasks(part.tasks)} />
        ) : pattern ? (
          <PatternOpening
            part={part}
            pattern={pattern}
            onPractise={() => setTasks(pattern.tasks)}
          />
        ) : request.error ? (
          <>
            <ErrorBox message={request.error} />
            <Bottom>
              <Button label={tr("Try again")} onPress={() => writePattern(part)} />
              <Button kind="text" label={tr("Skip this part")} onPress={() => nextPart()} />
            </Bottom>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" style={{ marginTop: 40 }} />
            <Text center>{tr("Looking for the pattern in your mistakes…")}</Text>
          </>
        )}
      </Screen>
    );
  }
  if (index === null) {
    return (
      <Screen>
        {title}
        <Text variant="headline">{tr("Made from your own mistakes")}</Text>
        <Words variant="large">
          {tr("It picks what keeps going wrong, and what you knew before and then forgot.")}
        </Words>
        <Bottom>
          <Button label={tr("Start")} onPress={start} />
        </Bottom>
        {parts.map((p) => (
          <Card key={p.title}>
            <Row gap={16} style={{ alignItems: "flex-start" }}>
              <IconBadge size={30} hue={skillHues[p.skill]} name={skillIcons[p.skill]} />
              <Fill>
                <Text variant="title">{p.title}</Text>
                <Words>{p.about}</Words>
              </Fill>
            </Row>
          </Card>
        ))}
      </Screen>
    );
  }
  return (
    <Screen scrollKey="summary">
      {title}
      <Summary results={results} isReplay={isReplay} onAgain={again} />
    </Screen>
  );
}

function PartOpening({ part, onPractise }: { part: LessonPart; onPractise: () => void }) {
  return (
    <>
      <Words variant="large">{part.about}</Words>
      {part.rules.map((section) => (
        <Rule key={section.heading} section={section} />
      ))}
      {part.rules.length > 0 && <Text variant="title">{tr("What went wrong")}</Text>}
      {part.points.map(({ miss, reason }) => (
        <AnswerCard key={miss.topic + miss.item + miss.at} answer={miss} note={reason} />
      ))}
      <Bottom>
        <Button label={tr("Practise")} onPress={onPractise} />
      </Bottom>
    </>
  );
}

type PatternProps = { part: LessonPart; pattern: PatternLesson; onPractise: () => void };

function PatternOpening({ part, pattern, onPractise }: PatternProps) {
  return (
    <>
      <Card style={{ gap: 8 }}>
        <Words isKnown variant="heading">{pattern.title}</Words>
        <Words isKnown variant="large">{pattern.about}</Words>
      </Card>
      <Text variant="title">{tr("What went wrong")}</Text>
      {pattern.examples.slice(0, maxExamples).map((i) => (
        <AnswerCard key={i} answer={part.points[i].miss} note={part.points[i].reason} />
      ))}
      <Bottom>
        <Button label={tr("Practise")} onPress={onPractise} />
      </Bottom>
    </>
  );
}

type SummaryProps = {
  results: { part: LessonPart; right: number; total: number }[];
  isReplay: boolean;
  onAgain: () => void;
};

function Summary({ results, isReplay, onAgain }: SummaryProps) {
  const right = results.reduce((sum, r) => sum + r.right, 0);
  const total = results.reduce((sum, r) => sum + r.total, 0);
  return (
    <>
      <RoundResult right={right} total={total} />
      {!isReplay && (
        <Text variant="large" center>
          {right === total
            ? tr("These are done. They only come back if they go wrong again.")
            : tr("What you missed comes back in your next lesson.")}
        </Text>
      )}
      {results.map(({ part, ...r }) => (
        <Card key={part.title}>
          <Row gap={16}>
            <Icon name={skillIcons[part.skill]} size={32} />
            <Text style={{ flex: 1 }}>{part.title}</Text>
            <Text variant="title">
              {r.right} / {r.total}
            </Text>
          </Row>
        </Card>
      ))}
      <TaskEnd onAgain={onAgain} />
    </>
  );
}
