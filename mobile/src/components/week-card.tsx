import { router } from "expo-router";
import { View } from "react-native";
import type { Skill } from "../core/answers";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { startedExam } from "../state/exams";
import type { WeekPlan } from "../state/week";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { skillHues, skillIcons, skillLabel, skillRoutes } from "./skills";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const weekdayName = (day: number) => tr(weekdays[day]);

export const plannedLabel = (skill: Skill) =>
  skill === "exam" ? tr("Weekly test") : skillLabel(skill);

/** Opens what is planned. */
export function startPlanned(skill: Skill) {
  const { hasKey, level } = useApp.getState();
  if (skill === "lesson") router.push("/today");
  else if (skill === "speaking" && hasKey) router.push("/talk");
  else if (skill !== "exam") router.push(skillRoutes[skill]);
  else if (hasKey) {
    startedExam.set({ level, isWeekly: true });
    router.push("/sit-exam");
  } else router.push({ pathname: "/level-check", params: { weekly: "1" } });
}

/** The days of the week, ticked when done. Opens the plan. */
export function WeekCard({ plan: { week, days, planned, isDone } }: { plan: WeekPlan }) {
  const theme = useTheme();
  return (
    <Card style={{ gap: 12, padding: 14 }} onPress={() => router.push("/week")}>
      <Row gap={8}>
        <Text variant="title" style={{ flex: 1 }}>
          {isDone ? tr("Done for today!") : tr("Today: {0}", plannedLabel(planned.skill))}
        </Text>
        <Icon name="chevron-right" />
      </Row>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {days.map((skill, day) => {
          const done = week.done.includes(day);
          const now = day === planned.day;
          return (
            <View
              key={day}
              accessible
              accessibilityLabel={`${weekdayName(day)}: ${plannedLabel(skill)}${done ? " ✓" : ""}`}
              style={{ alignItems: "center", gap: 4 }}
            >
              <Text variant="small" weight={now ? 900 : 600}>
                {weekdayName(day)[0].toUpperCase()}
              </Text>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 3,
                  borderColor: now ? theme.primary : done ? theme.hues.green : theme.field,
                  backgroundColor: done ? theme.hues.green : theme.field,
                }}
              >
                <Icon
                  name={done ? "check" : skillIcons[skill]}
                  size={20}
                  color={done ? "#ffffff" : now ? theme.hues[skillHues[skill]] : undefined}
                />
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
