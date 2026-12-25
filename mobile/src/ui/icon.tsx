import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import { speak } from "../device/speech";
import { tr } from "../languages/tr";
import type { Hue } from "./palettes";
import { useTheme } from "./theme";

export type IconName = ComponentProps<typeof MaterialIcons>["name"];

type IconProps = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 24, color }: IconProps) {
  const { onSurfaceVariant } = useTheme();
  return <MaterialIcons name={name} size={size} color={color ?? onSurfaceVariant} />;
}

export function IconButton({
  label,
  onPress,
  ...icon
}: IconProps & { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => ({ padding: 10, opacity: pressed ? 0.5 : 1 })}
    >
      <Icon {...icon} />
    </Pressable>
  );
}

/** Says `text` out loud. */
export const SpeakButton = ({ text, ...icon }: { text: string; size?: number; color?: string }) => (
  <IconButton name="volume-up" label={tr("Listen")} onPress={() => speak(text)} {...icon} />
);

/** On a square of its own colour. */
export function IconBadge({ name, hue, size = 22 }: { name: IconName; hue: Hue; size?: number }) {
  const { hues } = useTheme();
  return (
    <View style={{ backgroundColor: hues[hue], borderRadius: size * 0.55, padding: size * 0.35 }}>
      <Icon name={name} size={size} color="#ffffff" />
    </View>
  );
}
