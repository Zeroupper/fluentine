import { topics, type Answer } from "../core/answers";
import { directionCode } from "../core/srs";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { skillIcons, skillLabel } from "./skills";
import { Words } from "./words";

/** A word translated into the language already known. */
export const isAnsweredInKnown = ({ topic }: Answer) =>
  topic.startsWith(topics.word) && topic.endsWith(directionCode.toKnown);

type Props = { answer: Answer; note: string; showSkill?: boolean };

/** A logged mistake: the question, what was answered, and what is right. */
export function AnswerCard({ answer, note, showSkill }: Props) {
  const { topic, item, question, given, correct } = answer;
  const toKnown = isAnsweredInKnown(answer);
  const toTarget =
    topic.startsWith(topics.sentence) ||
    (topic.startsWith(topics.word) && !toKnown) ||
    // A sentence of the tutor, built from its translation.
    item === correct;
  return (
    <Card style={{ gap: 6 }}>
      {showSkill && (
        <Row gap={6}>
          <Icon name={skillIcons[answer.skill]} size={18} />
          <Text variant="small">{skillLabel(answer.skill)}</Text>
        </Row>
      )}
      <Words isKnown={toTarget} variant="title">
        {question}
      </Words>
      {given !== "" && <Line verdict="wrong" text={given} inTarget={!toKnown} />}
      <Line verdict="correct" text={correct} inTarget={!toKnown} />
      {note !== "" && <Words isKnown variant="small">{note}</Words>}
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
  const color = useTheme().verdicts[verdict].text;
  return (
    <Row gap={8} style={{ alignItems: "flex-start" }}>
      <Icon name={verdict === "correct" ? "check" : "close"} color={color} />
      <Words isKnown={!inTarget} size={17} weight={800} color={color} style={{ flex: 1 }}>
        {text}
      </Words>
    </Row>
  );
}
