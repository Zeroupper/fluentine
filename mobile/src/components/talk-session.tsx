import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator } from "react-native";
import type { Scene } from "../ai/role-play";
import { markTalk, startTalk } from "../ai/talk";
import type { Level } from "../core/level";
import type { Talk, TalkLine, TalkMarks } from "../core/talk";
import { tr } from "../languages/tr";
import { logAnswer } from "../state/app";
import { goalsRecord } from "../state/goals";
import { learnerRecord } from "../state/week";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { AnswerCard } from "./answer-card";
import { Conversation } from "./conversation";
import { useRequest } from "./use-request";
import { Words } from "./words";

type Props = {
  level: Level;
  /** Without one, the tutor thinks of something that fits the learner. */
  scene?: Scene;
  onMarked: (marks: TalkMarks) => void;
  /** Nothing was said, or it could not be. */
  onSkip: () => void;
  /** Above the marks. */
  title: (marks: TalkMarks) => string;
  /** The buttons below them. */
  end: ReactNode;
};

/** One conversation: the situation, the talk, and what the tutor thinks of it. */
export function TalkSession({ level, scene, onMarked, onSkip, title, end }: Props) {
  const [talk, setTalk] = useState<Talk>();
  const [isTalking, setIsTalking] = useState(false);
  const [said, setSaid] = useState<TalkLine[]>();
  const [marks, setMarks] = useState<TalkMarks>();
  const request = useRequest();

  const prepare = () => request.run(() => startTalk(level, goalsRecord(), scene), setTalk);
  useEffect(() => {
    prepare();
    // Once: another conversation is another session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function mark(lines: TalkLine[]) {
    if (!talk) return;
    if (lines.every((l) => l.by === "partner")) return onSkip();
    setSaid(lines);
    request.run(
      () => markTalk(talk, lines, learnerRecord()),
      (result) => {
        logTalk(result, lines);
        setMarks(result);
        onMarked(result);
      },
    );
  }

  if (marks) {
    return (
      <Screen>
        <Words variant="headline">{title(marks)}</Words>
        <Marks marks={marks} />
        <Bottom>{end}</Bottom>
      </Screen>
    );
  }
  if (talk && isTalking && !said) {
    return <Conversation talk={talk} level={level} onDone={mark} />;
  }
  const skip = <Button kind="text" label={tr("I can’t speak now")} onPress={onSkip} />;
  if (talk && !said) {
    return (
      <Screen>
        <Words variant="headline">{talk.title}</Words>
        <Card>
          <Words isKnown variant="large">{talk.situation}</Words>
        </Card>
        <Words>
          {tr("You have up to 3 minutes. The microphone turns on by itself when it is your turn.")}
        </Words>
        <Bottom>
          <Button icon="mic" label={tr("Start talking")} onPress={() => setIsTalking(true)} />
          {skip}
        </Bottom>
      </Screen>
    );
  }
  return (
    <Screen>
      {request.error ? (
        <ErrorBox message={request.error} />
      ) : (
        <>
          <ActivityIndicator size="large" />
          <Text center>
            {said
              ? tr("Your tutor is thinking about what you said…")
              : tr("Preparing your conversation…")}
          </Text>
        </>
      )}
      {request.error && (
        <Bottom>
          <Button label={tr("Try again")} onPress={() => (said ? mark(said) : prepare())} />
          {skip}
        </Bottom>
      )}
    </Screen>
  );
}

const asAnswer = ({ question, said, better, why }: TalkMarks["mistakes"][number]) => ({
  skill: "speaking" as const,
  topic: "talk",
  item: "",
  question,
  given: said,
  correct: better,
  note: why,
});

/** One conversation is one try, however many mistakes are in it. */
function logTalk({ mistakes }: TalkMarks, lines: TalkLine[]) {
  mistakes.forEach((m, i) => logAnswer({ ...asAnswer(m), right: false, firstTry: i === 0 }));
  if (mistakes.length > 0) return;
  const text = lines.findLast((l) => l.by === "learner")!.text;
  logAnswer({
    ...asAnswer({ question: lines[0].text, said: text, better: text, why: "" }),
    right: true,
    firstTry: true,
  });
}

function Marks({ marks: { summary, good, focus, mistakes } }: { marks: TalkMarks }) {
  const part = (title: string, text: string) => (
    <Card style={{ gap: 6 }}>
      <Words variant="heading">{title}</Words>
      <Words isKnown>{text}</Words>
    </Card>
  );
  return (
    <>
      <Words isKnown variant="large">{summary}</Words>
      {part(tr("What went well"), good)}
      {part(tr("What to work on"), focus)}
      <Words variant="heading" style={{ marginTop: 12 }}>
        {mistakes.length > 0 ? tr("Your mistakes") : tr("I found no mistakes.")}
      </Words>
      {mistakes.map((m, i) => (
        <AnswerCard
          key={i}
          answer={{ ...asAnswer(m), right: false, firstTry: false, at: 0 }}
          note={m.why}
        />
      ))}
    </>
  );
}
