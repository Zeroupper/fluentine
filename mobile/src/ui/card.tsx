import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { Pressable } from "./pressable";
import { raised, useTheme } from "./theme";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/** One that can be pressed stands out. */
export function Card({ children, onPress, disabled, color, style }: Props) {
  const theme = useTheme();
  const look: ViewStyle = {
    backgroundColor: color ?? theme.card,
    borderRadius: 22,
    padding: 18,
    opacity: disabled ? 0.5 : 1,
  };
  if (!onPress) return <View style={[look, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        look,
        { borderWidth: 2, borderColor: theme.line },
        raised({ edge: theme.line }, pressed),
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

/** Side by side: something, then what fills the rest, then something. */
export const Row = ({
  children,
  gap = 12,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;

/** The part of a Row that takes the free space. */
export const Fill = ({ children }: { children: ReactNode }) => (
  <View style={{ flex: 1 }}>{children}</View>
);

export function Divider() {
  const { line } = useTheme();
  return <View style={{ height: 2, backgroundColor: line, marginVertical: 12 }} />;
}
