import { router } from "expo-router";
import { Pressable, View } from "react-native";
import type { MistakeArea, Quote } from "../core/record";
import { tr } from "../languages/tr";
import { Card, Divider, Row } from "../ui/card";
import { Icon, IconBadge } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { isAnsweredInKnown, Line } from "./answer-card";
import { skillHues, skillIcons, skillLabel, skillRoutes } from "./skills";
import { Words } from "./words";

const maxAreas = 4;

type Props = {
  /** The worst first. */
  areas: MistakeArea[];
  /** What the next lesson is about. */
  mistake?: Quote;
};

/** Where the learner goes wrong; a tap on it practises that. */
export function TroubleCard({ areas, mistake }: Props) {
  const inTarget = !!mistake && !isAnsweredInKnown(mistake.mistake);
  return (
    <Card style={{ gap: 14 }}>
      <View>
        <Words variant="headline">{tr("Where it goes wrong")}</Words>
        <Words variant="small">{tr("Mistakes of the last two weeks, still to fix")}</Words>
      </View>
      {areas.slice(0, maxAreas).map((area) => (
        <Area key={area.skill} {...area} share={area.count / areas[0].count} />
      ))}
      {mistake && (
        <View style={{ gap: 6 }}>
          <Divider />
          <Words weight={800}>{tr("Your next lesson works on this:")}</Words>
          <Line verdict="wrong" text={mistake.given} inTarget={inTarget} />
          <Line verdict="correct" text={mistake.correct} inTarget={inTarget} />
        </View>
      )}
    </Card>
  );
}

function Area({ skill, count, share }: MistakeArea & { share: number }) {
  const { field, hues } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${skillLabel(skill)}: ${count}`}
      onPress={() => router.push(skillRoutes[skill])}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
    >
      <Row>
        <IconBadge name={skillIcons[skill]} hue={skillHues[skill]} />
        <View style={{ flex: 1, gap: 6 }}>
          <Row>
            <Text weight={800} style={{ flex: 1 }}>
              {skillLabel(skill)}
            </Text>
            <Text weight={900}>{count}</Text>
          </Row>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: field }}>
            <View
              style={{
                height: 10,
                borderRadius: 5,
                width: `${share * 100}%`,
                backgroundColor: hues[skillHues[skill]],
              }}
            />
          </View>
        </View>
        <Icon name="chevron-right" />
      </Row>
    </Pressable>
  );
}
