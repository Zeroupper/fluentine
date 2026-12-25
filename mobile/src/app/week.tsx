import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { AddKey } from "../components/add-key";
import { GoalsCard } from "../components/goals-card";
import { ImprovementCard, LevelAdvice } from "../components/improvement-card";
import { Mascot } from "../components/mascot";
import { skillHues, skillIcons, skillLabel } from "../components/skills";
import { plannedLabel, startPlanned, weekdayName } from "../components/week-card";
import { useRequest } from "../components/use-request";
import { Words } from "../components/words";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { markSeen, weekPlan, writeReview } from "../state/week";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Icon } from "../ui/icon";
import { Group, ListRow } from "../ui/list";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

/** The tutor looks back at last week, and shows what this one is for. */
export default function WeekPlan() {
  const { hues } = useTheme();
  const { hasKey, level } = useApp();
  const [{ week, days, planned, isDone }, setPlan] = useState(weekPlan);
  const request = useRequest();
  const { review, focus, done } = week;

  const refresh = useCallback(() => setPlan(weekPlan()), []);
  // A day may have been done since.
  useFocusEffect(refresh);

  const write = () => request.run(writeReview, refresh);
  useEffect(() => {
    markSeen();
    if (hasKey && !review) write();
    // Once a week is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const about = review && [
    { title: tr("What got better"), text: review.better },
    { title: tr("What is still missing"), text: review.missing },
    { title: tr("What we will work on"), text: review.plan },
    { title: tr("How to get better"), text: review.tip },
  ];
  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Your week") }} />
      <View style={{ alignItems: "center" }}>
        <Mascot pose="pointing" scarf={false} size={130} playing />
      </View>
      {review ? (
        <Words isKnown variant="large">{review.summary}</Words>
      ) : request.busy ? (
        <>
          <ActivityIndicator size="large" />
          <Text center>{tr("Your tutor is looking at your answers…")}</Text>
        </>
      ) : (
        <Words variant="large">
          {tr(
            "You are at level {0}. This week we work most on: {1}, {2}.",
            level.toUpperCase(),
            skillLabel(focus[0]),
            skillLabel(focus[1]),
          )}
        </Words>
      )}
      {request.error && (
        <>
          <ErrorBox message={request.error} />
          <Button kind="outlined" label={tr("Try again")} onPress={write} />
        </>
      )}
      <GoalsCard />
      <LevelAdvice />
      {about?.map(({ title, text }) => (
        <Card key={title} style={{ gap: 6 }}>
          <Words variant="heading">{title}</Words>
          <Words isKnown>{text}</Words>
        </Card>
      ))}
      <Group title={tr("The plan")}>
        {days.map((skill, day) => (
          <ListRow
            key={day}
            icon={skillIcons[skill]}
            hue={skillHues[skill]}
            title={plannedLabel(skill)}
            about={weekdayName(day)}
            end={
              done.includes(day) ? (
                <Icon name="check-circle" size={28} color={hues.green} />
              ) : (
                <Icon name="radio-button-unchecked" size={28} />
              )
            }
          />
        ))}
      </Group>
      <ImprovementCard />
      {!hasKey && <AddKey about={tr("Your tutor then plans the week from your own mistakes")} />}
      <Bottom>
        <Button
          label={
            isDone ? tr("One more lesson") : tr("Start: {0}", plannedLabel(planned.skill))
          }
          onPress={() => startPlanned(isDone ? "lesson" : planned.skill)}
        />
      </Bottom>
    </Screen>
  );
}
