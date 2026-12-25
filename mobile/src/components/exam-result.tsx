import {
  examResult,
  isRight,
  minimumPercent,
  passAveragePercent,
  type ExamAttempt,
  type ExamQuestion,
  type Mark,
  type Section,
} from "../core/exam";
import { tr } from "../languages/tr";
import { Card, Divider, Fill, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { ProgressBar } from "../ui/progress";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { ImprovementCard, LevelAdvice } from "./improvement-card";
import { TaskEnd } from "./task-end";
import { Words } from "./words";

const labels: Record<Section, string> = {
  speaking: "Speaking",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
};
export const sectionLabel = (section: Section) => tr(labels[section]);

/** A marked exam. */
export function ExamResult({ attempt, onAgain }: { attempt: ExamAttempt; onAgain: () => void }) {
  const { verdicts } = useTheme();
  const { exam, answers, marks, feedback } = attempt;
  const { sections, average, failed, passed } = examResult(attempt);
  const { isWeekly } = exam;
  const tint = verdicts[passed ? "correct" : isWeekly ? "almost" : "wrong"];
  const markOf = new Map(marks.map((m) => [m.id, m]));
  return (
    <Screen scrollKey="result">
      <Card color={tint.background} style={{ alignItems: "center", gap: 8 }}>
        <Icon name={passed ? "verified" : "replay"} size={48} color={tint.text} />
        <Text variant="title" color={tint.text} center>
          {isWeekly
            ? tr("Your week at {0}: {1}%", exam.level.toUpperCase(), average)
            : passed
              ? tr("You passed! {0} level complete.", exam.level.toUpperCase())
              : tr("Not passed yet — keep practising.")}
        </Text>
        {!isWeekly && <Text color={tint.text}>{tr("Average: {0}%", average)}</Text>}
      </Card>
      {feedback !== "" && (
        <Card style={{ gap: 8 }}>
          <Text variant="title">{tr("Feedback")}</Text>
          <Words isKnown>{feedback}</Words>
        </Card>
      )}
      {sections.map(({ section, percent }) => {
        const enough = percent >= minimumPercent;
        return (
          <Row key={section}>
            <Icon
              name={enough ? "check-circle" : "error-outline"}
              color={verdicts[enough ? "correct" : "wrong"].text}
            />
            <Fill>
              <Text>{sectionLabel(section)}</Text>
              <ProgressBar value={percent / 100} />
            </Fill>
            <Text variant="label">{percent}%</Text>
          </Row>
        );
      })}
      {isWeekly && (
        <>
          <LevelAdvice />
          <ImprovementCard />
        </>
      )}
      {!passed && !isWeekly && (
        <Text>
          {failed.length === 0
            ? tr("Your average is {0}%, you need {1}% to pass.", average, passAveragePercent)
            : tr(
                "You scored below {0}% in: {1}.",
                minimumPercent,
                failed.map(sectionLabel).join(", "),
              )}
        </Text>
      )}
      <Divider />
      <Text variant="title">{tr("Answers")}</Text>
      {exam.parts
        .flatMap((p) => p.questions)
        .map((q) => (
          <MarkCard key={q.id} question={q} mark={markOf.get(q.id)} given={answers[q.id] ?? ""} />
        ))}
      <TaskEnd onAgain={onAgain} />
    </Screen>
  );
}

function MarkCard(props: { question: ExamQuestion; mark?: Mark; given: string }) {
  const { question, mark, given } = props;
  const { verdicts } = useTheme();
  const right = mark !== undefined && isRight(mark);
  return (
    <Card style={{ gap: 6 }}>
      <Row gap={8} style={{ alignItems: "flex-start" }}>
        <Icon
          name={right ? "check-circle" : "cancel"}
          color={verdicts[right ? "correct" : "wrong"].text}
        />
        <Words style={{ flex: 1 }}>{question.prompt}</Words>
        {mark && question.options.length === 0 && <Text variant="label">{mark.score}%</Text>}
      </Row>
      <Text>{tr("Your answer: {0}", given || tr("(blank)"))}</Text>
      {!right && mark?.expected && (
        <Words weight={800}>{tr("Correct answer: {0}", mark.expected)}</Words>
      )}
      {!!mark?.explanation && <Words isKnown>{mark.explanation}</Words>}
    </Card>
  );
}
