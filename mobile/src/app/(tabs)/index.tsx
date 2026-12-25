import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { firstTryScore } from "../../core/weak-spots";
import { skillIcons, skillLabel } from "../../components/skills";
import { tr } from "../../languages/tr";
import { refreshProgress, useApp } from "../../state/app";
import { cardChoice, startCards } from "../../state/cards";
import { personalLesson } from "../../state/lesson";
import { Button } from "../../ui/button";
import { Card, Fill, Row } from "../../ui/card";
import { Icon } from "../../ui/icon";
import { ProgressBar, ProgressRing } from "../../ui/progress";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function Home() {
  // The day may have changed since, and with it what is due.
  useFocusEffect(useCallback(refreshProgress, []));
  return (
    <Screen>
      <LessonCard />
      <WordsCard />
      <WeekCard />
    </Screen>
  );
}

/** The way into the personal lesson, saying what it will be about. */
function LessonCard() {
  const { primaryContainer, onPrimaryContainer: color } = useTheme();
  const [parts, setParts] = useState(personalLesson);
  useFocusEffect(useCallback(() => setParts(personalLesson()), []));
  return (
    <Card color={primaryContainer} style={{ gap: 10 }}>
      <Text variant="heading" color={color}>
        {tr("Your personal lesson")}
      </Text>
      {parts.length === 0 ? (
        <Text variant="large" color={color}>
          {tr(
            "Nothing to fix right now. What you get wrong while practising turns into a lesson here.",
          )}
        </Text>
      ) : (
        <>
          <Text variant="large" color={color}>
            {tr("From your own mistakes:")}
          </Text>
          {parts.map((part) => (
            <Row key={part.title}>
              <Icon name={skillIcons[part.skill]} color={color} />
              <Text variant="title" color={color} style={{ flex: 1 }}>
                {part.title}
              </Text>
            </Row>
          ))}
          <Button label={tr("Start my lesson")} onPress={() => router.push("/lesson")} />
        </>
      )}
    </Card>
  );
}

function WordsCard() {
  const { learned, words, mastered, due, levels } = useApp((s) => s.stats);
  return (
    <Card style={{ gap: 12 }}>
      <Row gap={20}>
        <ProgressRing value={learned / words} />
        <Fill>
          <Text variant="title">{tr("{0} / {1} words learned", learned, words)}</Text>
          <Text>{tr("{0} mastered", mastered)}</Text>
          {due > 0 && <Text>{tr("{0} to repeat today", due)}</Text>}
        </Fill>
      </Row>
      <Button label={tr("Practise words")} onPress={() => startCards(cardChoice())} />
      {levels
        .filter((l) => l.words > 0)
        .map((l) => (
          <Row key={l.level}>
            <Text>{l.level.toUpperCase()}</Text>
            <Fill>
              <ProgressBar value={l.learned / l.words} />
            </Fill>
            <Text>
              {l.learned} / {l.words}
            </Text>
          </Row>
        ))}
    </Card>
  );
}

const week = 7 * 24 * 60 * 60_000;
const percent = ({ right, total }: { right: number; total: number }) =>
  Math.round((right / total) * 100);

/** The last seven days: how much was right first time, by skill, against the
 * week before. */
function WeekCard() {
  const answers = useApp((s) => s.answers);
  const [now, setNow] = useState(Date.now);
  useFocusEffect(useCallback(() => setNow(Date.now()), []));
  const score = firstTryScore(answers, now - week, Infinity);
  const before = firstTryScore(answers, now - 2 * week, now - week);
  if (score.total === 0) return null;
  const weakestFirst = [...score.bySkill].sort(
    ([, a], [, b]) => a.right / a.total - b.right / b.total,
  );
  return (
    <Card style={{ gap: 12 }}>
      <Text variant="heading">{tr("Your week")}</Text>
      <Text variant="large">
        {[
          tr("{0}% right first time", percent(score)),
          before.total > 0 && tr("{0}% the week before", percent(before)),
        ]
          .filter(Boolean)
          .join(", ")}
      </Text>
      {weakestFirst.map(([skill, s]) => (
        <Fill key={skill}>
          <Row gap={8} style={{ marginBottom: 4 }}>
            <Icon name={skillIcons[skill]} size={22} />
            <Text style={{ flex: 1 }}>{skillLabel(skill)}</Text>
            <Text>
              {s.right} / {s.total}
            </Text>
          </Row>
          <ProgressBar value={s.right / s.total} />
        </Fill>
      ))}
      <Button
        kind="outlined"
        label={tr("See all my mistakes")}
        onPress={() => router.push("/mistakes")}
      />
    </Card>
  );
}
