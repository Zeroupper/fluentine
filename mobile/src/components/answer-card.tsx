import type { Answer } from "../core/answers";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { skillIcons, skillLabel } from "./skills";

type Props = { answer: Answer; note: string; showSkill?: boolean };

/** A logged mistake: the question, what was answered, and what is right. */
export function AnswerCard({ answer, note, showSkill }: Props) {
  const { question, given, correct } = answer;
  return (
    <Card style={{ gap: 6 }}>
      {showSkill && (
        <Row gap={6}>
          <Icon name={skillIcons[answer.skill]} size={18} />
          <Text variant="small">{skillLabel(answer.skill)}</Text>
        </Row>
      )}
      <Text variant="title">{question}</Text>
      {given !== "" && <Line verdict="wrong" text={given} />}
      <Line verdict="correct" text={correct} />
      {note !== "" && <Text variant="small">{note}</Text>}
    </Card>
  );
}

type LineProps = { verdict: "correct" | "wrong"; text: string };

export function Line({ verdict, text }: LineProps) {
  const color = useTheme().verdicts[verdict].text;
  return (
    <Row gap={8} style={{ alignItems: "flex-start" }}>
      <Icon name={verdict === "correct" ? "check" : "close"} color={color} />
      <Text size={17} weight={800} color={color} style={{ flex: 1 }}>
        {text}
      </Text>
    </Row>
  );
}
