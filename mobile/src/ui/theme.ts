import { useColorScheme } from "react-native";
import { useApp, type ThemeName } from "../state/app";
import { palettes, type Palette } from "./palettes";

export const themes: Record<ThemeName, { title: string; about: string }> = {
  classic: { title: "Classic", about: "Bright and playful" },
  rock70: { title: "Rock '70", about: "Burnt orange, gold, avocado" },
};

export type Verdict = "correct" | "almost" | "wrong";
type Tint = { background: string; text: string };

const verdicts: Record<"light" | "dark", Record<Verdict, Tint>> = {
  light: {
    correct: { background: "#dcf7e8", text: "#0b6b3f" },
    almost: { background: "#fff2cc", text: "#6b4500" },
    wrong: { background: "#ffe3e7", text: "#b3193a" },
  },
  dark: {
    correct: { background: "#173d33", text: "#63e6a8" },
    almost: { background: "#43351a", text: "#ffd76b" },
    wrong: { background: "#45202f", text: "#ff9fac" },
  },
};

export type Theme = Palette & { dark: boolean; verdicts: Record<Verdict, Tint> };

const build = (name: ThemeName, scheme: "light" | "dark"): Theme => ({
  ...palettes[name][scheme],
  dark: scheme === "dark",
  verdicts: verdicts[scheme],
});

// Built once, so a theme is the same object on every render.
const built = {
  classic: { light: build("classic", "light"), dark: build("classic", "dark") },
  rock70: { light: build("rock70", "light"), dark: build("rock70", "dark") },
};

/** The chosen colours, light or dark like the phone. */
export function useTheme(): Theme {
  const name = useApp((s) => s.theme);
  return built[name][useColorScheme() === "dark" ? "dark" : "light"];
}

/** The same colour in shadow. */
const shade = (hex: string) =>
  hex.replace(/[\da-f]{2}/g, (c) =>
    Math.round(parseInt(c, 16) * 0.7)
      .toString(16)
      .padStart(2, "0"),
  );

const depth = 5;

/** A thick edge under a surface, which sinks when pressed. The edge is a shade
 * of `color`, or `edge` itself. */
export const raised = (look: { color: string } | { edge: string }, pressed = false) => ({
  marginBottom: depth,
  boxShadow: [
    {
      offsetX: 0,
      offsetY: pressed ? 1 : depth,
      color: "edge" in look ? look.edge : shade(look.color),
    },
  ],
  transform: [{ translateY: pressed ? depth - 1 : 0 }],
});
