import { topics, type Answer } from "../core/answers";
import { directionCode } from "../core/srs";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { skillIcons, skillLabel } from "./skills";
import { Words } from "./words";

type Props = { answer: Answer; note: string; showSkill?: boolean };

/** A logged mistake: the question, what was answered, and what is right. */
export function AnswerCard({ answer, note, showSkill }: Props) {
  const { topic, question, given, correct } = answer;
  const isWord = topic.startsWith(topics.word);
  const toKnown = isWord && topic.endsWith(directionCode.toKnown);
  const toTarget = topic.startsWith(topics.sentence) || (isWord && !toKnown);
  const Question = toTarget ? Text : Words;
  return (
    <Card style={{ gap: 6 }}>
      {showSkill && (
        <Row gap={6}>
          <Icon name={skillIcons[answer.skill]} size={18} />
          <Text variant="small">{skillLabel(answer.skill)}</Text>
        </Row>
      )}
      <Question variant="title">{question}</Question>
      {given !== "" && <Line verdict="wrong" text={given} inTarget={!toKnown} />}
      <Line verdict="correct" text={correct} inTarget={!toKnown} />
      {note !== "" && <Text variant="small">{note}</Text>}
    </Card>
  );
}

type LineProps = {
  verdict: "correct" | "wrong";
  text: string;
  /** In the language being learnt. */
  inTarget?: boolean;
};

export function Line({ verdict, text, inTarget }: LineProps) {
  const Content = inTarget ? Words : Text;
  const color = useTheme().verdicts[verdict].text;
  return (
    <Row gap={8} style={{ alignItems: "flex-start" }}>
      <Icon name={verdict === "correct" ? "check" : "close"} color={color} />
      <Content size={17} weight={800} color={color} style={{ flex: 1 }}>
        {text}
      </Content>
    </Row>
  );
}
