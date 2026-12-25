/** White text can be read on every hue. */
export const hues = {
  coral: "#de2c50",
  orange: "#c25200",
  green: "#12824f",
  blue: "#0f74cf",
  purple: "#8250f0",
  teal: "#0a7f8c",
  grey: "#667089",
};
export type Hue = keyof typeof hues;

export const palettes = {
  light: {
    primary: "#ffc52e",
    onPrimary: "#3a2600",
    /** The primary colour for text and icons. */
    accent: "#8a5a00",
    surface: "#f3f6fd",
    onSurface: "#16203a",
    onSurfaceVariant: "#55607a",
    card: "#ffffff",
    field: "#e2e8f5",
    line: "#ccd5e8",
  },
  dark: {
    primary: "#ffc52e",
    onPrimary: "#3a2600",
    accent: "#ffc52e",
    surface: "#121a2b",
    onSurface: "#ffffff",
    onSurfaceVariant: "#a9b5cd",
    card: "#1d2840",
    field: "#2b3753",
    line: "#364566",
  },
};

export type Palette = (typeof palettes)["light"];
