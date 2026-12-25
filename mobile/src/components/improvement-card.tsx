import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { betterLevel, improvement, maxPoints, points, type Score } from "../core/check";
import { levels } from "../core/level";
import { tr } from "../languages/tr";
import { setLevel, useApp } from "../state/app";
import { allChecks } from "../state/checks";
import { Button } from "../ui/button";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { ProgressBar } from "../ui/progress";
import { Text } from "../ui/text";
import { skillIcons, skillLabel } from "./skills";
import { Words } from "./words";

const name = ({ level, percent }: Score) => `${level.toUpperCase()} ${percent}%`;

/** Also up to date after going back from a test. */
function useChecks() {
  const [checks, setChecks] = useState(allChecks);
  useFocusEffect(useCallback(() => setChecks(allChecks()), []));
  return checks;
}

/** Each skill in the first test against the latest one. */
export function ImprovementCard() {
  const skills = improvement(useChecks());
  if (skills.length === 0) return null;
  const isCompared = skills.some((s) => s.times > 1);
  return (
    <Card style={{ gap: 14 }}>
      <View>
        <Words variant="heading">{isCompared ? tr("From the start until now") : tr("Where you start")}</Words>
        <Words variant="small">
          {isCompared
            ? tr("Your first test and your latest one")
            : tr("Your next test shows how much better you got")}
        </Words>
      </View>
      {skills.map(({ skill, first, latest, times }) => (
        <View key={skill} style={{ gap: 6 }}>
          <Row gap={8}>
            <Icon name={skillIcons[skill]} size={22} />
            <Text style={{ flex: 1 }}>{skillLabel(skill)}</Text>
            <Text weight={800}>
              {times > 1 ? `${name(first)} → ${name(latest)}` : name(latest)}
            </Text>
          </Row>
          <ProgressBar value={points(latest) / maxPoints} />
        </View>
      ))}
      <Words variant="small">
        {tr(
          "The bar goes from {0} to {1}.",
          levels[0].toUpperCase(),
          levels[levels.length - 1].toUpperCase(),
        )}
      </Words>
    </Card>
  );
}

/** Offers another level when the latest test was too easy or too hard. */
export function LevelAdvice() {
  const level = useApp((s) => s.level);
  const checks = useChecks();
  const better = betterLevel(checks, level);
  if (!better) return null;
  const isHarder = levels.indexOf(better) > levels.indexOf(level);
  return (
    <Card style={{ gap: 12 }}>
      <Words variant="title">
        {isHarder
          ? tr("{0} is getting easy for you. Ready for {1}?", level.toUpperCase(), better.toUpperCase())
          : tr("{0} is still hard. A step back to {1} makes it stick.", level.toUpperCase(), better.toUpperCase())}
      </Words>
      <Button label={tr("Change to {0}", better.toUpperCase())} onPress={() => setLevel(better)} />
    </Card>
  );
}
