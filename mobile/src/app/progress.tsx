import { Stack } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerCard } from "../components/answer-card";
import { skillIcons, skillLabel } from "../components/skills";
import type { Skill } from "../core/answers";
import { dayOf } from "../core/days";
import { shortDate } from "../core/lesson";
import { firstTryScore } from "../core/weak-spots";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Card, Fill, Row } from "../ui/card";
import { Chips } from "../ui/choice";
import { Icon } from "../ui/icon";
import { ProgressBar, ProgressRing } from "../ui/progress";
import { Text } from "../ui/text";

/** The words, the score of the week, then every wrong answer, newest first. */
export default function Progress() {
  const insets = useSafeAreaInsets();
  const wrong = useApp((s) => s.answers)
    .filter((a) => !a.right)
    .reverse();
  const skills = [...new Set(wrong.map((a) => a.skill))];
  const [only, setOnly] = useState<Skill | null>(null);
  const shown = only ? wrong.filter((a) => a.skill === only) : wrong;
  return (
    <>
      <Stack.Screen options={{ title: tr("Your progress") }} />
      <FlatList
        data={shown}
        keyExtractor={(a, i) => `${a.at}:${i}`}
        contentContainerStyle={{ padding: 20, paddingBottom: 20 + insets.bottom, gap: 14 }}
        ListEmptyComponent={<Text center>{tr("No mistakes yet.")}</Text>}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <WordsCard />
            <WeekCard />
            {wrong.length > 0 && (
              <>
                <Text variant="headline">{tr("My mistakes")}</Text>
                <Chips<Skill | null>
                  options={[
                    { value: null, label: tr("All") },
                    ...skills.map((value) => ({ value, label: skillLabel(value) })),
                  ]}
                  selected={[only]}
                  onPress={setOnly}
                />
              </>
            )}
          </View>
        }
        renderItem={({ item, index }) => {
          const day = dayOf(item.at);
          const newDay = index === 0 || dayOf(shown[index - 1].at) !== day;
          return (
            <View style={{ gap: 10 }}>
              {newDay && (
                <Text variant="title" style={{ marginTop: 8 }}>
                  {day === dayOf(Date.now()) ? tr("Today") : shortDate(item.at)}
                </Text>
              )}
              <AnswerCard answer={item} note={item.note} showSkill />
            </View>
          );
        }}
      />
    </>
  );
}

function WordsCard() {
  const { learned, words, mastered, due, levels } = useApp((s) => s.stats);
  return (
    <Card style={{ gap: 14 }}>
      <Row gap={20}>
        <ProgressRing value={learned / words} />
        <Fill>
          <Text variant="title">{tr("{0} / {1} words learned", learned, words)}</Text>
          <Text>{tr("{0} mastered", mastered)}</Text>
          {due > 0 && <Text>{tr("{0} to repeat today", due)}</Text>}
        </Fill>
      </Row>
      {levels
        .filter((l) => l.words > 0)
        .map((l) => (
          <Row key={l.level}>
            <Text variant="label">{l.level.toUpperCase()}</Text>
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
  const [now] = useState(Date.now);
  const score = firstTryScore(answers, now - week, Infinity);
  const before = firstTryScore(answers, now - 2 * week, now - week);
  if (score.total === 0) return null;
  const weakestFirst = [...score.bySkill].sort(
    ([, a], [, b]) => a.right / a.total - b.right / b.total,
  );
  return (
    <Card style={{ gap: 14 }}>
      <View>
        <Text variant="heading">{tr("Your week")}</Text>
        <Text variant="title">{tr("{0}% right first time", percent(score))}</Text>
        {before.total > 0 && <Text>{tr("{0}% the week before", percent(before))}</Text>}
      </View>
      {weakestFirst.map(([skill, s]) => (
        <View key={skill} style={{ gap: 6 }}>
          <Row gap={8}>
            <Icon name={skillIcons[skill]} size={22} />
            <Text style={{ flex: 1 }}>{skillLabel(skill)}</Text>
            <Text>
              {s.right} / {s.total}
            </Text>
          </Row>
          <ProgressBar value={s.right / s.total} />
        </View>
      ))}
    </Card>
  );
}
