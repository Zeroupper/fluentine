import type { ComponentProps } from "react";
import { Text as NativeText, TextInput, type TextProps } from "react-native";
import { useApp } from "../state/app";
import { useTheme } from "./theme";

/** Each weight is a font of its own. */
export const fonts = {
  600: "Nunito_600SemiBold",
  800: "Nunito_800ExtraBold",
  900: "Nunito_900Black",
} as const;

const variants = {
  small: { fontSize: 14, weight: 600 },
  body: { fontSize: 16, weight: 600 },
  large: { fontSize: 18, weight: 600 },
  label: { fontSize: 17, weight: 800 },
  title: { fontSize: 18, weight: 800 },
  heading: { fontSize: 22, weight: 900 },
  headline: { fontSize: 25, weight: 900 },
  word: { fontSize: 40, weight: 900 },
} as const;

/** Whether words are too wide to have something beside them. */
export const useBigText = () => useApp((s) => s.textScale > 1.4);

type Props = TextProps & {
  variant?: keyof typeof variants;
  /** Instead of the ones of the variant. */
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
  center?: boolean;
};

/** Text at the size chosen in Settings, which replaces the phone's own. */
export function Text({ variant = "body", size, weight, color, center, style, ...props }: Props) {
  const { onSurface } = useTheme();
  const scale = useApp((s) => s.textScale);
  const font = variants[variant];
  const fontSize = (size ?? font.fontSize) * scale;
  return (
    <NativeText
      allowFontScaling={false}
      {...props}
      style={[
        {
          fontFamily: fonts[weight ?? font.weight],
          fontSize,
          lineHeight: fontSize * 1.35,
          color: color ?? onSurface,
        },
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
      selectionColor={theme.primary}
      {...props}
      style={[
        {
          fontFamily: fonts[600],
          fontSize: size * scale,
          color: theme.onSurface,
          backgroundColor: theme.card,
          borderColor: theme.line,
          borderWidth: 2,
          borderRadius: 18,
          padding: 16,
        },
        style,
      ]}
    />
  );
}
