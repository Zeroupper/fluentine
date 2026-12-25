import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Text } from "./text";
import { useTheme } from "./theme";

/** Both are filled to `value`, from 0 to 1. */
type Props = { value: number };

export function ProgressBar({ value }: Props) {
  const { primary, field } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height: 10, borderRadius: 5, backgroundColor: field, overflow: "hidden" }}
    >
      <View
        style={{ height: 10, borderRadius: 5, backgroundColor: primary, width: `${value * 100}%` }}
      />
    </View>
  );
}

const size = 84;
const stroke = 9;
const radius = (size - stroke) / 2;
const length = 2 * Math.PI * radius;

export function ProgressRing({ value }: Props) {
  const { primary, field } = useTheme();
  const ring = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: stroke, fill: "none" };
  return (
    <View
      style={{
        width: size,
        height: size,
        alignSelf: "center",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle {...ring} stroke={field} />
        <Circle
          {...ring}
          stroke={primary}
          strokeDasharray={length}
          strokeDashoffset={length * (1 - value)}
          rotation={-90}
          origin={size / 2}
        />
      </Svg>
      <Text variant="small" style={{ fontWeight: "700" }}>
        {Math.round(value * 100)}%
      </Text>
    </View>
  );
}
