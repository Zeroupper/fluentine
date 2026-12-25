import type { ComponentProps } from "react";
import { Text as NativeText, TextInput, type TextProps } from "react-native";
import { useApp } from "../state/app";
import { useTheme } from "./theme";

const variants = {
  small: { fontSize: 14 },
  body: { fontSize: 16 },
  large: { fontSize: 18 },
  label: { fontSize: 17, fontWeight: "700" },
  title: { fontSize: 18, fontWeight: "700" },
  heading: { fontSize: 22, fontWeight: "800" },
  headline: { fontSize: 24, fontWeight: "800" },
  word: { fontSize: 40, fontWeight: "800" },
} as const;

type Props = TextProps & {
  variant?: keyof typeof variants;
  /** Instead of the size of the variant. */
  size?: number;
  color?: string;
  center?: boolean;
};

/** Text at the size chosen in Settings, which replaces the phone's own. */
export function Text({ variant = "body", size, color, center, style, ...props }: Props) {
  const { onSurface } = useTheme();
  const scale = useApp((s) => s.textScale);
  const { fontSize, ...font } = variants[variant];
  const scaled = (size ?? fontSize) * scale;
  return (
    <NativeText
      allowFontScaling={false}
      {...props}
      style={[
        font,
        { fontSize: scaled, lineHeight: scaled * 1.35, color: color ?? onSurface },
        center && { textAlign: "center" },
        style,
      ]}
    />
  );
}

type InputProps = ComponentProps<typeof TextInput> & { size?: number };

export function Input({ size = 20, style, ...props }: InputProps) {
  const theme = useTheme();
  const scale = useApp((s) => s.textScale);
  return (
    <TextInput
      allowFontScaling={false}
      placeholderTextColor={theme.onSurfaceVariant}
      selectionColor={theme.primaryContainer}
      {...props}
      style={[
        {
          fontSize: size * scale,
          color: theme.onSurface,
          backgroundColor: theme.field,
          borderRadius: 16,
          padding: 16,
        },
        style,
      ]}
    />
  );
}
