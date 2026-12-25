import type { Answer } from "../core/answers";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { skillIcons, skillLabel } from "./skills";

type Props = { answer: Answer; note: string; showSkill?: boolean };

/** A logged mistake: the question, what was answered, and what is right. */
export function AnswerCard({ answer, note, showSkill }: Props) {
  return (
    <Card style={{ gap: 6 }}>
      {showSkill && (
        <Row gap={6}>
          <Icon name={skillIcons[answer.skill]} size={18} />
          <Text variant="small">{skillLabel(answer.skill)}</Text>
        </Row>
      )}
      <Text variant="title">{answer.question}</Text>
      {answer.given !== "" && <Line verdict="wrong" text={answer.given} />}
      <Line verdict="correct" text={answer.correct} />
      {note !== "" && <Text variant="small">{note}</Text>}
    </Card>
  );
}

export function Line({ verdict, text }: { verdict: "correct" | "wrong"; text: string }) {
  const color = useTheme().verdicts[verdict].text;
  return (
    <Row gap={8} style={{ alignItems: "flex-start" }}>
      <Icon name={verdict === "correct" ? "check" : "close"} color={color} />
      <Text size={17} color={color} style={{ flex: 1, fontWeight: "600" }}>
        {text}
      </Text>
    </Row>
  );
}
