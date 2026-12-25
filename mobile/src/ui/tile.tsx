import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Icon, type IconName } from "./icon";
import type { Hue } from "./palettes";
import { Text, useBigText } from "./text";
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

/** Two side by side, or one above the other when the text is big. */
export const TilePair = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: useBigText() ? "column" : "row", gap: 14 }}>{children}</View>
);

/** A big coloured way into something. */
export function Tile({ icon, hue, title, about, onPress, ...props }: Props) {
  const big = useBigText();
  const wide = props.wide || big;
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
