import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, View } from "react-native";
import { Buddy } from "../../components/buddy";
import { skillHues, skillIcons, skillLabel } from "../../components/skills";
import { topics } from "../../core/answers";
import { weekday, weekStart } from "../../core/days";
import type { LessonPart } from "../../core/lesson";
import { findWeakSpots } from "../../core/weak-spots";
import { tr } from "../../languages/tr";
import { refreshProgress, useApp } from "../../state/app";
import { cardChoice, sessionCards, startCards } from "../../state/cards";
import { personalLesson } from "../../state/lesson";
import { Button } from "../../ui/button";
import { Card, Row } from "../../ui/card";
import { Icon } from "../../ui/icon";
import { Group, ListRow } from "../../ui/list";
import { ProgressBar } from "../../ui/progress";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { raised, useTheme } from "../../ui/theme";
import { Tile } from "../../ui/tile";

const next = () => ({ cards: sessionCards(cardChoice()).length, lesson: personalLesson() });

export default function Home() {
  const [{ cards, lesson }, setNext] = useState(next);
  // The day may have changed since, and with it what is due.
  useFocusEffect(
    useCallback(() => {
      const refresh = () => {
        refreshProgress();
        setNext(next());
      };
      refresh();
      const opened = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => opened.remove();
    }, []),
  );
  return (
    <Screen>
      <Buddy />
      <TodayCard cards={cards} />
      <Tiles lesson={lesson} />
      <LevelCard />
      <Group>
        <ListRow
          icon="insights"
          hue="teal"
          title={tr("Your progress")}
          about={tr("Your words, your week and your mistakes")}
          onPress={() => router.push("/progress")}
        />
      </Group>
    </Screen>
  );
}

const secondsPerCard = 15;

/** The streak, and the one thing to do now. */
function TodayCard({ cards }: { cards: number }) {
  const { primary, onPrimary } = useTheme();
  const { streak, exercisesToday } = useApp((s) => s.stats);
  const title =
    exercisesToday > 0
      ? tr("Today is done!")
      : streak > 0
        ? tr("Keep the fire going!")
        : tr("Light the fire!");
  return (
    <Card color={primary} style={[{ gap: 4 }, raised({ color: primary })]}>
      <Text variant="headline" color={onPrimary}>
        {title}
      </Text>
      <Text weight={800} color={onPrimary}>
        {cards > 0
          ? tr("{0} cards, about {1} min", cards, Math.ceil((cards * secondsPerCard) / 60))
          : tr("No cards to practise with these settings.")}
      </Text>
      <Week />
      {cards > 0 ? (
        <Button
          kind="white"
          label={exercisesToday > 0 ? tr("One more round") : tr("Let’s go")}
          onPress={() => startCards(cardChoice())}
        />
      ) : (
        <Button
          kind="white"
          label={tr("Choose cards")}
          onPress={() => router.navigate("/cards")}
        />
      )}
    </Card>
  );
}

/** Monday to Sunday, with a tick on every day something was finished. */
function Week() {
  const { primary, onPrimary } = useTheme();
  const activeDays = useApp((s) => s.stats.activeDays);
  const monday = weekStart(Date.now());
  const today = weekday(Date.now());
  return (
    <Row gap={0} style={{ justifyContent: "space-between", marginVertical: 14 }}>
      {tr("M T W T F S S")
        .split(" ")
        .map((letter, i) => {
          const done = activeDays.some((d) => weekStart(d) === monday && weekday(d) === i);
          return (
            <View key={i} style={{ alignItems: "center", gap: 4 }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: i === today ? 3 : 0,
                  borderColor: onPrimary,
                  backgroundColor: done ? onPrimary : `${onPrimary}26`,
                }}
              >
                {done && <Icon name="check" size={20} color={primary} />}
              </View>
              <Text variant="small" weight={800} color={onPrimary}>
                {letter}
              </Text>
            </View>
          );
        })}
    </Row>
  );
}

function Tiles({ lesson }: { lesson: LessonPart[] }) {
  const hasKey = useApp((s) => s.hasKey);
  const needsKey = tr("Needs your key");
  return (
    <View style={{ gap: 14 }}>
      <Row gap={14} style={{ alignItems: "stretch" }}>
        {lesson.length > 0 ? (
          <Tile
            icon="auto-fix-high"
            hue="coral"
            title={tr("Fix mistakes")}
            about={lesson.map((part) => part.title).join(", ")}
            onPress={() => router.push("/lesson")}
          />
        ) : (
          <Tile
            icon={skillIcons.reading}
            hue="coral"
            title={skillLabel("reading")}
            about={hasKey ? tr("A short text") : needsKey}
            onPress={() => router.push(hasKey ? "/reading" : "/api-key")}
          />
        )}
        <GrammarTile />
      </Row>
      <Row gap={14} style={{ alignItems: "stretch" }}>
        <Tile
          icon={skillIcons.speaking}
          hue={skillHues.speaking}
          title={skillLabel("speaking")}
          about={tr("Say a sentence")}
          onPress={() => router.push("/speaking")}
        />
        <Tile
          icon={skillIcons.rolePlay}
          hue={skillHues.rolePlay}
          title={skillLabel("rolePlay")}
          about={hasKey ? tr("Pick a scene") : needsKey}
          onPress={() => router.push(hasKey ? "/role-play" : "/api-key")}
        />
      </Row>
    </View>
  );
}

/** The first lesson that is not done yet, or else the one that needs it most. */
function GrammarTile() {
  const { grammar, finishedLessons, answers } = useApp();
  const lesson =
    grammar.find((l) => !finishedLessons.has(l.id)) ??
    findWeakSpots(answers, Date.now())
      .map((spot) => grammar.find((l) => topics.grammar + l.id === spot.topic))
      .find((l) => l !== undefined);
  return (
    <Tile
      icon={skillIcons.grammar}
      hue={skillHues.grammar}
      title={skillLabel("grammar")}
      about={lesson?.title ?? tr("All lessons done")}
      onPress={() =>
        lesson
          ? router.push({ pathname: "/grammar/[id]", params: { id: lesson.id } })
          : router.navigate("/grammar")
      }
    />
  );
}

/** How far the learner is in the first level with words left to learn. */
function LevelCard() {
  const { onSurfaceVariant } = useTheme();
  const levels = useApp((s) => s.stats.levels).filter((l) => l.words > 0);
  const current = levels.find((l) => l.learned < l.words) ?? levels[levels.length - 1];
  return (
    <Card style={{ gap: 10 }}>
      <Row>
        <Text variant="label" style={{ flex: 1 }}>
          {tr("Level {0}", current.level.toUpperCase())}
        </Text>
        <Text color={onSurfaceVariant}>{tr("{0} / {1} words", current.learned, current.words)}</Text>
      </Row>
      <ProgressBar value={current.learned / current.words} />
    </Card>
  );
}
