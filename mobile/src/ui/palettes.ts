/** White text can be read on every hue. */
const bright = {
  coral: "#de2c50",
  orange: "#c25200",
  green: "#12824f",
  blue: "#0f74cf",
  purple: "#8250f0",
  teal: "#0a7f8c",
  grey: "#667089",
};
const earthy: typeof bright = {
  coral: "#b8391b",
  orange: "#a35a0c",
  green: "#66701c",
  blue: "#2f6f73",
  purple: "#8a3f5e",
  teal: "#4f6b4a",
  grey: "#7a6558",
};
export type Hue = keyof typeof bright;

export const palettes = {
  classic: {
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
      hues: bright,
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
      hues: bright,
    },
  },
  rock70: {
    light: {
      primary: "#c1440e",
      onPrimary: "#ffffff",
      accent: "#a83a0a",
      surface: "#f4e7ce",
      onSurface: "#180f0c",
      onSurfaceVariant: "#5c4a40",
      card: "#fbf3e4",
      field: "#e9d6b3",
      line: "#d8c096",
      hues: earthy,
    },
    dark: {
      primary: "#e0a526",
      onPrimary: "#2b1700",
      accent: "#e0a526",
      surface: "#1c1310",
      onSurface: "#ffffff",
      onSurfaceVariant: "#d3bdb3",
      card: "#2a1e19",
      field: "#3f3028",
      line: "#544137",
      hues: earthy,
    },
  },
};

export type Palette = (typeof palettes)["classic"]["light"];
