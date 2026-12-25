import type { ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "./theme";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, onPress, disabled, color, style }: Props) {
  const theme = useTheme();
  const look: StyleProp<ViewStyle> = [
    {
      backgroundColor: color ?? theme.card,
      borderColor: theme.cardBorder,
      borderWidth: 1,
      borderRadius: 20,
      padding: 16,
      marginVertical: 6,
      overflow: "hidden",
      opacity: disabled ? 0.5 : 1,
    },
    style,
  ];
  if (!onPress) return <View style={look}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      android_ripple={{ color: `${theme.onSurface}22`, foreground: true }}
      style={look}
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
  const { outlineVariant } = useTheme();
  return (
    <View style={{ height: 1, backgroundColor: outlineVariant, opacity: 0.4, marginVertical: 16 }} />
  );
}
