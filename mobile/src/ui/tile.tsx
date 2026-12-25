import { View } from "react-native";
import { Icon, type IconName } from "./icon";
import type { Hue } from "./palettes";
import { Pressable } from "./pressable";
import { Text } from "./text";
import { raised, useTheme } from "./theme";

type Props = {
  icon: IconName;
  hue: Hue;
  title: string;
  about: string;
  onPress: () => void;
  /** Icon and text side by side, instead of one above the other. */
  wide?: boolean;
};

/** A big coloured way into something. */
export function Tile({ icon, hue, title, about, onPress, wide }: Props) {
  const color = useTheme().hues[hue];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: color, borderRadius: 22, padding: 16, gap: 8 },
        wide ? { flexDirection: "row", alignItems: "center", gap: 16 } : { flex: 1 },
        raised({ color }, pressed),
      ]}
    >
      <Icon name={icon} size={36} color="#ffffff" />
      <View style={wide && { flex: 1 }}>
        <Text variant="title" weight={900} color="#ffffff">
          {title}
        </Text>
        <Text variant="small" color="#ffffff" numberOfLines={2}>
          {about}
        </Text>
      </View>
    </Pressable>
  );
}
