import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { rolePlay, scenes, type RolePlay, type Turn } from "../ai/role-play";
import { Line } from "../components/answer-card";
import { useConfirmLeave } from "../components/confirm";
import { RoundResult } from "../components/round-result";
import { Correction, SentenceBuilder } from "../components/sentence-builder";
import { useRequest } from "../components/use-request";
import { Words } from "../components/words";
import { topics } from "../core/answers";
import { shuffle } from "../core/shuffle";
import type { Word } from "../courses";
import { missedWordIds } from "../data/reviews";
import { speak, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { Button } from "../ui/button";
import { Card, Fill, Row } from "../ui/card";
import { LevelPicker } from "../ui/choice";
import { ErrorBox, FeedbackCard } from "../ui/feedback";
import { Icon, SpeakButton, type IconName } from "../ui/icon";
import { ProgressBar } from "../ui/progress";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";

/** Fewer than this rarely share a scene. */
const minMissed = 3;

/** Pick a scene, then answer your partner by building each sentence from word
 * tiles. Nothing here changes the cards. */
export default function RolePlayScreen() {
  const [game, setGame] = useState<{ play: RolePlay; round: number }>();
  useEffect(() => stopSpeaking, []);
  return (
    <>
      <Stack.Screen options={{ title: game?.play.title ?? tr("Role-play") }} />
      {game ? (
        <Play
          key={game.round}
          play={game.play}
          isReplay={game.round > 0}
          onAgain={() => setGame({ ...game, round: game.round + 1 })}
          onNew={() => setGame(undefined)}
        />
      ) : (
        <Setup onPlay={(play) => setGame({ play, round: 0 })} />
      )}
    </>
  );
}

function recentlyMissed(): Word[] {
  const { db, book } = useApp.getState();
  // The deck has some words twice, but the AI names them by their text.
  const byTarget = new Map<string, Word>();
  for (const word of missedWordIds(db, 20).map(book.byId)) {
    if (word && !byTarget.has(word.target)) byTarget.set(word.target, word);
  }
  return [...byTarget.values()];
}

function Setup({ onPlay }: { onPlay: (play: RolePlay) => void }) {
  const level = useApp((s) => s.level);
  const [missed] = useState(recentlyMissed);
  const request = useRequest();
  const create = (source: Parameters<typeof rolePlay>[1]) =>
    request.run(() => rolePlay(level, source), onPlay);
  const enough = missed.length >= minMissed;
  return (
    <Screen>
      <LevelPicker disabled={request.busy} />
      {request.error && <ErrorBox message={request.error} />}
      <Text variant="title" style={{ marginTop: 12 }}>
        {request.busy ? tr("Writing your text…") : tr("Pick a scene")}
      </Text>
      <SceneCard
        icon="style"
        title={tr("From my missed words")}
        about={
          enough
            ? missed
                .slice(0, 6)
                .map((w) => w.target)
                .join(", ")
            : tr("Opens once you have missed {0} words in Vocabulary.", minMissed)
        }
        disabled={!enough || request.busy}
        // A random part of them, so that the next scene is another one.
        onPress={() => create({ missed: shuffle(missed).slice(0, 12) })}
      />
      {scenes.map((scene) => (
        <SceneCard
          key={scene.title}
          icon={scene.icon}
          title={tr(scene.title)}
          about={tr(scene.goal)}
          disabled={request.busy}
          onPress={() => create({ scene })}
        />
      ))}
    </Screen>
  );
}

type SceneProps = {
  icon: IconName;
  title: string;
  about: string;
  disabled: boolean;
  onPress: () => void;
};

const SceneCard = ({ icon, title, about, disabled, onPress }: SceneProps) => (
  <Card onPress={onPress} disabled={disabled}>
    <Row gap={16}>
      <Icon name={icon} size={32} />
      <Fill>
        <Text variant="title">{title}</Text>
        <Text>{about}</Text>
      </Fill>
      <Icon name="chevron-right" />
    </Row>
  </Card>
);

type PlayProps = {
  play: RolePlay;
  /** The answers are known, so nothing counts as a first try. */
  isReplay: boolean;
  onAgain: () => void;
  onNew: () => void;
};

function Play({ play: { turns }, isReplay, onAgain, onNew }: PlayProps) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<ReadonlySet<number>>(new Set());
  useConfirmLeave(index < turns.length);

  if (index === turns.length) {
    // A word is only ticked if every sentence with it was right first time.
    const words = new Map<Word, boolean>();
    turns.forEach(({ word }, i) => {
      if (word) words.set(word, (words.get(word) ?? true) && !failed.has(i));
    });
    return (
      <Screen>
        <RoundResult right={turns.length - failed.size} total={turns.length} />
        {[...words].map(([word, right]) => (
          <Line
            key={word.id}
            verdict={right ? "correct" : "wrong"}
            text={`${word.target} – ${word.known[0]}`}
          />
        ))}
        <Bottom>
          <Button label={tr("Play again")} onPress={onAgain} />
          <Button kind="text" label={tr("New role-play")} onPress={onNew} />
        </Bottom>
      </Screen>
    );
  }
  return (
    <TurnView
      key={index}
      turn={turns[index]}
      progress={index / turns.length}
      firstTry={!isReplay && !failed.has(index)}
      onWrong={() => setFailed(new Set(failed).add(index))}
      onNext={() => {
        stopSpeaking();
        setIndex(index + 1);
        if (index + 1 === turns.length) finishExercise();
      }}
    />
  );
}

type TurnProps = {
  turn: Turn;
  progress: number;
  firstTry: boolean;
  onWrong: () => void;
  onNext: () => void;
};

function TurnView({ turn, progress, firstTry, onWrong, onNext }: TurnProps) {
  const language = tr(useApp((s) => s.course).target.name);
  const answer = turn.answer.join(" ");
  const [tiles] = useState(() => shuffle([...turn.answer, ...turn.wrong]));
  const [picked, setPicked] = useState<number[]>([]);
  const [right, setRight] = useState<boolean | null>(null);

  useEffect(() => speak(turn.question), [turn]);

  function check() {
    const built = picked.map((i) => tiles[i]).join(" ");
    const isRight = built.toLowerCase() === answer.toLowerCase();
    setRight(isRight);
    speak(answer);
    if (!isRight) onWrong();
    logAnswer({
      skill: "rolePlay",
      topic: topics.sentence + answer,
      question: turn.meaning,
      given: built,
      correct: answer,
      right: isRight,
      firstTry,
    });
  }

  return (
    <Screen top={<ProgressBar value={progress} />}>
      {turn.word && (
        <Row gap={4}>
          <Text style={{ flexShrink: 1 }}>
            {tr("Missed word: {0} – {1}", turn.word.target, turn.word.known[0])}
          </Text>
          <SpeakButton text={turn.word.target} />
        </Row>
      )}
      <Card>
        <Row>
          <Words variant="heading" style={{ flex: 1 }}>
            {turn.question}
          </Words>
          <SpeakButton text={turn.question} />
        </Row>
      </Card>
      <Words variant="label">{tr("Answer in {0}:", language)}</Words>
      <Text variant="title">{turn.meaning}</Text>
      <SentenceBuilder
        tiles={tiles}
        picked={picked}
        onChange={right === null ? setPicked : undefined}
        answer={right === false ? turn.answer : undefined}
      />
      {right === null ? (
        <Bottom>
          <Button label={tr("Check")} disabled={picked.length === 0} onPress={check} />
        </Bottom>
      ) : (
        <FeedbackCard
          verdict={right ? "correct" : "wrong"}
          title={right ? tr("Correct!") : tr("Not quite")}
          button={right ? tr("Next") : tr("Try again")}
          onNext={() => {
            if (right) return onNext();
            setPicked([]);
            setRight(null);
          }}
        >
          <Correction sentence={answer} built={picked.map((i) => tiles[i])} />
        </FeedbackCard>
      )}
    </Screen>
  );
}
