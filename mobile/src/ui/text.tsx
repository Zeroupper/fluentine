import { Children, createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { Text as NativeText, TextInput, type TextProps } from "react-native";
import { wordIn } from "../core/translate";
import { useApp } from "../state/app";
import { showTouchedWord, touchWord } from "../state/shown-word";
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

type Props = TextProps & {
  variant?: keyof typeof variants;
  /** Instead of the ones of the variant. */
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
  center?: boolean;
  /** All of it is in the known language. */
  known?: boolean;
};

/** What notices that a word is held, to translate it. A text would keep taps from
 * the button it is on, so there the button does. Nobody does where it would give
 * an answer away. */
export const HeldBy = createContext<"text" | "button" | "nobody">("text");

/** Missing from the types of a text, but every component has it. */
const onTouch = (token: string, known?: boolean) => ({
  onTouchStart: () => touchWord(token, known),
});

/** A space belongs to the word before it, so that a finger between two still hits
 * one. */
const holdable = (children: ReactNode, known?: boolean) =>
  Children.map(children, (child) =>
    typeof child !== "string"
      ? child
      : child.split(/(?<=[\s—–/])/).map((token, i) =>
          wordIn(token) ? (
            <NativeText key={i} allowFontScaling={false} {...onTouch(token, known)}>
              {token}
            </NativeText>
          ) : (
            token
          ),
        ),
  );

/** Text at the size chosen in Profile, which replaces the phone's own. Hold a word
 * to translate it. */
export function Text(props: Props) {
  const { variant = "body", size, weight, color, center, known, style, children, ...rest } = props;
  const heldBy = useContext(HeldBy);
  const { onSurface } = useTheme();
  const scale = useApp((s) => s.textScale);
  const font = variants[variant];
  const fontSize = (size ?? font.fontSize) * scale;
  return (
    <NativeText
      allowFontScaling={false}
      onLongPress={heldBy === "text" ? showTouchedWord : undefined}
      {...rest}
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
    >
      {heldBy === "nobody" ? children : holdable(children, known)}
    </NativeText>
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
