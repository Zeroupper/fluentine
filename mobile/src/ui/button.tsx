import { ActivityIndicator, type StyleProp, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./icon";
import { Pressable } from "./pressable";
import { Text } from "./text";
import type { Hue } from "./palettes";
import { raised, useTheme } from "./theme";

type Props = {
  label: string;
  onPress: () => void;
  /** `white` is for on top of a bright colour. */
  kind?: "filled" | "outlined" | "white" | "text";
  /** For a filled one, instead of the primary colour. */
  hue?: Hue;
  icon?: IconName;
  disabled?: boolean;
  /** Shows that it is working, and takes no more taps. */
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button(props: Props) {
  const { label, onPress, kind = "filled", hue, icon, disabled, busy, style } = props;
  const theme = useTheme();
  const { background, color, edge } = {
    filled: hue
      ? { background: theme.hues[hue], color: "#ffffff", edge: undefined }
      : { background: theme.primary, color: theme.onPrimary, edge: undefined },
    outlined: { background: theme.card, color: theme.accent, edge: theme.line },
    white: { background: "#ffffff", color: "#3a2600", edge: "#00000040" },
    text: { background: "transparent", color: theme.accent, edge: "transparent" },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 56,
          borderRadius: 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          paddingHorizontal: 20,
          paddingVertical: 12,
          backgroundColor: background,
          borderWidth: kind === "outlined" ? 2 : 0,
          borderColor: theme.line,
          opacity: disabled || busy ? 0.5 : 1,
        },
        raised(edge ? { edge } : { color: background }, pressed),
        style,
      ]}
    >
      {busy && <ActivityIndicator color={color} />}
      {icon && <Icon name={icon} color={color} />}
      <Text variant="label" size={19} weight={900} color={color} center style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}
