import { useColorScheme } from "react-native";
import { useApp, type ThemeName } from "../state/app";
import { palettes, type Palette } from "./palettes";

export const themes: Record<ThemeName, { title: string; about: string }> = {
  classic: { title: "Classic", about: "Clean, neutral indigo" },
  rock70: { title: "Rock '70", about: "Burnt orange, gold, avocado" },
};

export type Verdict = "correct" | "almost" | "wrong";
type Tint = { background: string; text: string };

const verdicts: Record<"light" | "dark", Record<Verdict, Tint>> = {
  light: {
    correct: { background: "#e8f5e9", text: "#1b5e20" },
    almost: { background: "#fff8e1", text: "#6b4500" },
    wrong: { background: "#ffebee", text: "#b71c1c" },
  },
  dark: {
    correct: { background: "#1b5e2066", text: "#a5d6a7" },
    almost: { background: "#ff6f0066", text: "#ffe082" },
    wrong: { background: "#b71c1c66", text: "#ef9a9a" },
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
