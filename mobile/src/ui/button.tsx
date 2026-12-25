import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from "react-native";
import { Icon, type IconName } from "./icon";
import { Text } from "./text";
import { useTheme } from "./theme";

type Props = {
  label: string;
  onPress: () => void;
  kind?: "filled" | "outlined" | "tonal" | "text";
  icon?: IconName;
  disabled?: boolean;
  /** Shows that it is working, and takes no more taps. */
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, kind = "filled", icon, disabled, busy, style }: Props) {
  const theme = useTheme();
  const { background, color } = {
    filled: { background: theme.primary, color: theme.onPrimary },
    tonal: { background: theme.secondaryContainer, color: theme.onSecondaryContainer },
    outlined: { background: "transparent", color: theme.primary },
    text: { background: "transparent", color: theme.primary },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      android_ripple={{ color: `${color}33`, foreground: true }}
      style={[
        {
          minHeight: 56,
          borderRadius: 16,
          overflow: "hidden",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          paddingHorizontal: 20,
          paddingVertical: 12,
          backgroundColor: background,
          borderWidth: kind === "outlined" ? 2 : 0,
          borderColor: theme.outline,
          opacity: disabled || busy ? 0.5 : 1,
        },
        style,
      ]}
    >
      {busy && <ActivityIndicator color={color} />}
      {icon && <Icon name={icon} color={color} />}
      <Text variant="label" color={color} center style={{ flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}
