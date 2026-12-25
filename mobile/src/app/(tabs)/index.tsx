import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, View } from "react-native";
import { AddKey } from "../../components/add-key";
import { Buddy } from "../../components/buddy";
import { LevelProgress } from "../../components/level-progress";
import { topics } from "../../core/answers";
import { dayOf } from "../../core/days";
import { tr } from "../../languages/tr";
import { refreshProgress, useApp } from "../../state/app";
import { lastLesson, mistakeToShow, todayLesson } from "../../state/today";
import { Button } from "../../ui/button";
import { Card, Fill, Row } from "../../ui/card";
import { Bottom, Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

const secondsPerTask = 20;
const tutorTasks = 7;
const unwritten = { message: "", title: "", about: "", tasks: [] };

function read() {
  const tutored = useApp.getState().hasKey;
  const lesson = todayLesson(tutored ? unwritten : undefined);
  return {
    lesson,
    size: lesson.tasks.length + (tutored ? tutorTasks : 0),
    last: lastLesson(),
    mistake: mistakeToShow(tutored ? undefined : lesson.tasks),
  };
}

/** One thing to do, and why it is this learner's. */
export default function Home() {
  const [{ lesson, size, last, mistake }, setNext] = useState(read);
  const hasKey = useApp((s) => s.hasKey);
  // The day may have changed since, and with it what is due.
  useFocusEffect(
    useCallback(() => {
      const refresh = () => {
        refreshProgress();
        setNext(read());
      };
      refresh();
      const opened = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => opened.remove();
    }, []),
  );
  const done = last !== undefined && dayOf(last.endedAt) === dayOf(Date.now());
  const grammar = lesson.tasks.some(
    (t) => t.topic.startsWith(topics.grammar) || t.topic.startsWith(topics.sentence),
  );
  const steps = [
    hasKey && (mistake ? tr("The rule behind your mistake") : tr("The rule you need most")),
    hasKey && tr("Practice written for you"),
    !hasKey && lesson.mistakes > 0 && tr("Mistakes to fix: {0}", lesson.mistakes),
    !hasKey && grammar && tr("Grammar and sentences"),
    lesson.newWords > 0 && tr("New words: {0}", lesson.newWords),
    lesson.reviews > 0 && tr("Words to review: {0}", lesson.reviews),
  ].filter((step) => typeof step === "string");
  return (
    <Screen>
      <Buddy
        news={
          !done && mistake
            ? tr(
                "You answered “{0}”. Right is “{1}”. Let’s fix that!",
                mistake.given,
                mistake.correct,
              )
            : undefined
        }
      />
      <Card style={{ gap: 12 }}>
        <Text variant="headline">{done ? tr("Today is done!") : tr("Today’s lesson")}</Text>
        {steps.map((step, i) => (
          <Step key={step} number={i + 1} text={step} />
        ))}
        <Text variant="small">{tr("About {0} min", Math.ceil((size * secondsPerTask) / 60))}</Text>
      </Card>
      {!hasKey && <AddKey about={tr("Your lessons are then written from your own mistakes")} />}
      <Card style={{ gap: 10 }}>
        {last && (
          <Text>
            {last.title
              ? tr("Last lesson, {0}: {1} of {2} right", last.title, last.right, last.total)
              : tr("Last lesson: {0} of {1} right", last.right, last.total)}
          </Text>
        )}
        <Text variant="label">{tr("Words learned")}</Text>
        <LevelProgress />
      </Card>
      <Bottom>
        <Button
          label={done ? tr("One more lesson") : tr("Start lesson")}
          onPress={() => router.push("/today")}
        />
      </Bottom>
    </Screen>
  );
}

function Step({ number, text }: { number: number; text: string }) {
  const { primary, onPrimary } = useTheme();
  return (
    <Row>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: primary,
        }}
      >
        <Text variant="small" weight={900} color={onPrimary}>
          {number}
        </Text>
      </View>
      <Fill>
        <Text weight={800}>{text}</Text>
      </Fill>
    </Row>
  );
}
