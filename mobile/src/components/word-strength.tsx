import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import type { Strength } from "../core/stats";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Fill, Row } from "../ui/card";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { Words } from "./words";

const size = 132;
const stroke = 20;
const radius = (size - stroke) / 2;
const length = 2 * Math.PI * radius;
const order: Strength[] = ["strong", "growing", "weak"];

/** How well the practised words are known, then level by level. */
export function WordStrength() {
  const { primary, field, hues } = useTheme();
  const levels = useApp((s) => s.stats.levels).filter((l) => l.words > 0);
  const colors = { strong: hues.green, growing: primary, weak: hues.coral };
  const labels = { strong: tr("Strong"), growing: tr("Getting there"), weak: tr("Needs work") };
  const counts = order.map((s) => levels.reduce((sum, l) => sum + l.strength[s], 0));
  const total = counts.reduce((sum, n) => sum + n, 0);
  const ring = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: stroke, fill: "none" };
  const before = (i: number) => counts.slice(0, i).reduce((sum, n) => sum + n, 0);
  return (
    <View style={{ gap: 16 }}>
      <Row gap={16}>
        <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
          <Svg width={size} height={size} style={{ position: "absolute" }}>
            <Circle {...ring} stroke={field} />
            {order.map(
              (s, i) =>
                counts[i] > 0 && (
                  <Circle
                    key={s}
                    {...ring}
                    stroke={colors[s]}
                    strokeDasharray={[(counts[i] / total) * length, length]}
                    rotation={(before(i) / total) * 360 - 90}
                    origin={size / 2}
                  />
                ),
            )}
          </Svg>
          <Text variant="heading">{total}</Text>
          <Words variant="small">{tr("words")}</Words>
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          {order.map((s, i) => (
            <Row key={s} gap={8}>
              <View
                style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: colors[s] }}
              />
              <Fill>
                <Words variant="small" weight={800}>
                  {labels[s]}
                </Words>
              </Fill>
              <Text weight={900}>{counts[i]}</Text>
            </Row>
          ))}
        </View>
      </Row>
      {levels.map(({ level, words, strength }) => (
        <Row key={level}>
          <Text variant="label">{level.toUpperCase()}</Text>
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              height: 14,
              borderRadius: 7,
              overflow: "hidden",
              backgroundColor: field,
            }}
          >
            {order.map((s) => (
              <View
                key={s}
                style={{ width: `${(strength[s] / words) * 100}%`, backgroundColor: colors[s] }}
              />
            ))}
          </View>
          <Text variant="small">
            {order.reduce((sum, s) => sum + strength[s], 0)} / {words}
          </Text>
        </Row>
      ))}
    </View>
  );
}
