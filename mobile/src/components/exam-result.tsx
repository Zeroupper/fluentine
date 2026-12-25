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
import { Button } from "../ui/button";
import { Card, Divider, Fill, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { ProgressBar } from "../ui/progress";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { Words } from "./words";

const labels: Record<Section, string> = {
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
};
export const sectionLabel = (section: Section) => tr(labels[section]);

/** A marked exam. */
export function ExamResult({ attempt, onNew }: { attempt: ExamAttempt; onNew: () => void }) {
  const { verdicts } = useTheme();
  const { exam, answers, marks, feedback } = attempt;
  const { sections, average, failed, passed } = examResult(attempt);
  const tint = verdicts[passed ? "correct" : "wrong"];
  const markOf = new Map(marks.map((m) => [m.id, m]));
  return (
    <Screen scrollKey="result">
      <Card color={tint.background} style={{ alignItems: "center", gap: 8 }}>
        <Icon name={passed ? "verified" : "replay"} size={48} color={tint.text} />
        <Text variant="title" color={tint.text} center>
          {passed
            ? tr("You passed! {0} level complete.", exam.level.toUpperCase())
            : tr("Not passed yet — keep practising.")}
        </Text>
        <Text color={tint.text}>{tr("Average: {0}%", average)}</Text>
      </Card>
      {feedback !== "" && (
        <Card style={{ gap: 8 }}>
          <Text variant="title">{tr("Feedback")}</Text>
          <Text>{feedback}</Text>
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
      {!passed && (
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
      <Bottom>
        <Button kind="outlined" icon="refresh" label={tr("New exam")} onPress={onNew} />
      </Bottom>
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
        <Text weight={800}>{tr("Correct answer: {0}", mark.expected)}</Text>
      )}
      {!!mark?.explanation && <Text>{mark.explanation}</Text>}
    </Card>
  );
}
