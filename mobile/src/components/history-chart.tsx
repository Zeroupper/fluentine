import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Polygon, Polyline, Text as SvgText } from "react-native-svg";
import { dayOf } from "../core/days";
import { history, ticks } from "../core/history";
import { shortDate } from "../core/lesson";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Row } from "../ui/card";
import { fonts, Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { Words } from "./words";

const height = 170;
const margin = 10;

/** The words learned so far and the mistakes still to fix, on one scale. Touch
 * a day for its numbers. */
export function HistoryChart() {
  const theme = useTheme();
  const learnedAt = useApp((s) => s.stats.learnedAt);
  const answers = useApp((s) => s.answers);
  const textScale = useApp((s) => s.textScale);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number>();
  const days = history(learnedAt, answers, Date.now());
  const last = days.length - 1;
  const index = Math.min(picked ?? last, last);
  const day = days[index];
  const yellow = theme.primary;
  const red = theme.hues.coral;

  const scale = ticks(Math.max(...days.flatMap((d) => [d.words, d.mistakes])));
  const top = scale[scale.length - 1];
  const fontSize = 12 * textScale;
  const left = String(top).length * fontSize * 0.62 + 8 + margin;
  const step = (width - left - margin) / last;
  const x = (i: number) => left + i * step;
  const y = (value: number) => height - margin - (value / top) * (height - 2 * margin);
  const words = days.map((d, i) => ({ x: x(i), y: y(d.words) }));
  const mistakes = days.map((d, i) => ({ x: x(i), y: y(d.mistakes) }));
  const line = (points: { x: number; y: number }[]) => points.map((p) => `${p.x},${p.y}`).join(" ");
  const stroke = {
    fill: "none",
    strokeWidth: 4,
    strokeLinejoin: "round",
    strokeLinecap: "round",
  } as const;

  const name = (at: number) => (at === dayOf(Date.now()) ? tr("Today") : shortDate(at));
  const pick = (touchX: number) =>
    setPicked(Math.max(0, Math.min(last, Math.round((touchX - left) / step))));
  return (
    <View style={{ gap: 10 }}>
      <View accessible accessibilityLiveRegion="polite" style={{ gap: 2 }}>
        <Text variant="small">{name(day.day)}</Text>
        <Legend color={yellow}>
          {tr("{0} words learned", day.words) + (day.newWords > 0 ? ` (+${day.newWords})` : "")}
        </Legend>
        <Legend color={red}>{tr("Mistakes left: {0}", day.mistakes)}</Legend>
      </View>
      <View
        testID="history"
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={tr("Your progress")}
        accessibilityValue={{ text: name(day.day) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={({ nativeEvent }) =>
          setPicked(
            Math.max(0, Math.min(last, index + (nativeEvent.actionName === "increment" ? 1 : -1))),
          )
        }
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        style={{ height }}
      >
        {width > 0 && (
          <Svg width={width} height={height} pointerEvents="none">
            {scale.map((value) => (
              <Line
                key={value}
                x1={left}
                x2={width - margin}
                y1={y(value)}
                y2={y(value)}
                stroke={theme.line}
                strokeWidth={1}
              />
            ))}
            {scale.map((value) => (
              <SvgText
                key={value}
                x={left - margin - 4}
                y={y(value) + fontSize * 0.35}
                textAnchor="end"
                fontFamily={fonts[600]}
                fontSize={fontSize}
                fill={theme.onSurfaceVariant}
              >
                {value}
              </SvgText>
            ))}
            <Polygon
              points={`${x(0)},${y(0)} ${line(words)} ${x(last)},${y(0)}`}
              fill={yellow}
              opacity={0.18}
            />
            <Line
              x1={x(index)}
              x2={x(index)}
              y1={0}
              y2={height}
              stroke={theme.line}
              strokeWidth={2}
            />
            <Polyline {...stroke} points={line(words)} stroke={yellow} />
            <Polyline {...stroke} points={line(mistakes)} stroke={red} />
            {[
              { ...words[index], color: yellow },
              { ...mistakes[index], color: red },
            ].map(({ color, ...at }) => (
              <Circle
                key={color}
                cx={at.x}
                cy={at.y}
                r={7}
                fill={color}
                stroke={theme.card}
                strokeWidth={3}
              />
            ))}
          </Svg>
        )}
      </View>
      <Row style={{ justifyContent: "space-between", paddingLeft: left - margin }}>
        <Text variant="small">{shortDate(days[0].day)}</Text>
        <Text variant="small">{tr("Today")}</Text>
      </Row>
    </View>
  );
}

function Legend({ color, children }: { color: string; children: string }) {
  return (
    <Row gap={8}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color }} />
      <Words weight={800} style={{ flex: 1 }}>
        {children}
      </Words>
    </Row>
  );
}
