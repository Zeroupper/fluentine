import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useConfirmLeave } from "../components/confirm";
import { WordFeedback, WordQuestion } from "../components/word-question";
import { topics } from "../core/answers";
import { checkAnswer, type Grade } from "../core/check-answer";
import { promptFor } from "../core/prompt";
import { cardKey, type Card as StudyCard } from "../core/session";
import { applyReview, newState, quality } from "../core/srs";
import { answerCard, nextCard, startStudy, type Study } from "../core/study";
import { missCounts, reviewStates, saveReview } from "../data/reviews";
import { praise, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { readCards } from "../state/cards";
import { finishExercise } from "../state/exercise";
import { Button } from "../ui/button";
import { Card, Fill, Row } from "../ui/card";
import { SpeakButton } from "../ui/icon";
import { ProgressBar, ProgressRing } from "../ui/progress";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

const ask = (card: StudyCard) => {
  const { book, course } = useApp.getState();
  return promptFor(book.byId(card.wordId)!, card.direction, { course, book });
};

const qualities = { correct: quality.correct, almost: quality.accentOnly, wrong: quality.wrong };

function saveFirstTry(card: StudyCard, grade: Grade) {
  const { db } = useApp.getState();
  const state =
    reviewStates(db).find((s) => cardKey(s) === cardKey(card)) ??
    newState(card.wordId, card.direction);
  saveReview(db, applyReview(state, qualities[grade], Date.now()), qualities[grade]);
}

export default function StudyScreen() {
  const { cards } = useLocalSearchParams<{ cards: string }>();
  const [round, setRound] = useState(() => ({ number: 0, cards: readCards(cards) }));
  return (
    <Round
      key={round.number}
      cards={round.cards}
      isPractice={round.number > 0}
      onAgain={(missed) => setRound({ number: round.number + 1, cards: missed })}
    />
  );
}

type RoundProps = {
  cards: StudyCard[];
  isPractice: boolean;
  onAgain: (missed: StudyCard[]) => void;
};

function Round({ cards, isPractice, onAgain }: RoundProps) {
  const [study, setStudy] = useState(() => startStudy(cards, isPractice));
  const [asked, setAsked] = useState(0); // a missed card may come straight back
  const [given, setGiven] = useState("");
  const [before] = useState(() => useApp.getState().stats);
  const card = study.queue.at(0);
  useConfirmLeave(card !== undefined);

  if (!card) return <Summary study={study} before={before} onAgain={onAgain} />;

  const prompt = ask(card);
  function submit(text: string) {
    if (!card || study.grade) return;
    const grade = checkAnswer(
      text,
      prompt.accepted,
      prompt.answerLanguage,
      useApp.getState().book.knows,
    );
    const next = answerCard(study, text, grade);
    if (next.firstTry) saveFirstTry(card, grade);
    if (grade !== "wrong") praise();
    logAnswer({
      skill: "words",
      topic: topics.word + cardKey(card),
      question: prompt.question,
      given: text.trim(),
      correct: prompt.answer,
      right: grade !== "wrong",
      firstTry: next.firstTry,
    });
    setGiven(text);
    setStudy(next);
  }

  function proceed() {
    stopSpeaking(); // the microphone of the next card must not hear it
    const next = nextCard(study);
    setStudy(next);
    setAsked(asked + 1);
    if (next.queue.length === 0) finishExercise();
  }

  return (
    <Screen
      scrollKey={asked}
      top={
        <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <ProgressBar value={study.resolved.size / study.total} />
        </View>
      }
    >
      <Stack.Screen options={{ title: tr("Vocabulary") }} />
      <WordQuestion
        key={asked}
        prompt={prompt}
        onSubmit={submit}
        feedback={
          study.grade && (
            <WordFeedback prompt={prompt} given={given} grade={study.grade} onNext={proceed} />
          )
        }
      />
    </Screen>
  );
}

type SummaryProps = {
  study: Study;
  before: { learned: number; mastered: number };
  onAgain: (missed: StudyCard[]) => void;
};

/** What the round was worth, and the words to work on. */
function Summary({ study: { total, missed }, before, onAgain }: SummaryProps) {
  const now = useApp((s) => s.stats);
  const [sessions] = useState(
    () => new Map(missCounts(useApp.getState().db).map((m) => [cardKey(m), m.count])),
  );
  const missedIn = (card: StudyCard) => sessions.get(cardKey(card)) ?? 0;
  const worstFirst = [...missed].sort(
    (a, b) => missedIn(b.card) - missedIn(a.card) || b.answers.length - a.answers.length,
  );
  const right = total - missed.length;
  const learned = now.learned - before.learned;
  const mastered = now.mastered - before.mastered;
  const notes = [
    learned > 0 && (learned === 1 ? tr("1 new word learned") : tr("{0} new words learned", learned)),
    mastered > 0 && tr("{0} mastered", mastered),
    now.due > 0 && (now.due === 1 ? tr("1 card still due") : tr("{0} cards still due", now.due)),
  ].filter((n) => n !== false);

  return (
    <Screen scrollKey="summary">
      <Stack.Screen options={{ title: tr("Done!") }} />
      <Card>
        <Row gap={20}>
          <ProgressRing value={right / total} />
          <Fill>
            <Text variant="title">{tr("{0} of {1} right first time", right, total)}</Text>
            {notes.map((note) => (
              <Text key={note} variant="small">
                {note}
              </Text>
            ))}
          </Fill>
        </Row>
      </Card>
      <Bottom>
        {missed.length === 0 ? (
          <Button label={tr("Back")} onPress={() => router.back()} />
        ) : (
          <Button
            label={
              missed.length === 1
                ? tr("Practise this word again")
                : tr("Practise these {0} again", missed.length)
            }
            onPress={() => onAgain(missed.map((m) => m.card))}
          />
        )}
      </Bottom>
      {missed.length > 0 && (
        <>
          <Text variant="heading" style={{ marginTop: 8 }}>
            {tr("Words to work on")}
          </Text>
          {worstFirst.map((m) => (
            <MissedCard key={cardKey(m.card)} {...m} sessions={missedIn(m.card)} />
          ))}
        </>
      )}
    </Screen>
  );
}

type MissedProps = { card: StudyCard; answers: string[]; sessions: number };

function MissedCard({ card, answers, sessions }: MissedProps) {
  const { verdicts } = useTheme();
  const { word, question, answer } = ask(card);
  const written = [...new Set(answers.filter(Boolean))].join(", ");
  const counts = [
    answers.length > 1 && tr("Wrong {0} times", answers.length),
    sessions > 1 && tr("Missed in {0} sessions", sessions),
  ].filter(Boolean);
  return (
    <Card>
      <Row>
        <Fill>
          <Text variant="title">
            {question}
            {"  "}
            <Text variant="title" color={verdicts.correct.text}>
              {answer}
            </Text>
          </Text>
          {written !== "" && (
            <Text color={verdicts.wrong.text}>{tr("You wrote: {0}", written)}</Text>
          )}
          {counts.length > 0 && <Text>{counts.join(" · ")}</Text>}
        </Fill>
        <SpeakButton text={word.target} />
      </Row>
    </Card>
  );
}
