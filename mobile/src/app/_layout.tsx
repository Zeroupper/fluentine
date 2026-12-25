import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { scheduleReminders } from "../device/reminders";
import { useApp } from "../state/app";
import { useHeaderStyle } from "../ui/navigation";
import { useTheme } from "../ui/theme";

export default function App() {
  const theme = useTheme();
  const header = useHeaderStyle();
  const opened = useApp((s) => s.opened);

  useEffect(() => {
    scheduleReminders();
  }, [opened]);

  const base = theme.dark ? DarkTheme : DefaultTheme;
  const colors = {
    ...base.colors,
    primary: theme.primary,
    background: theme.surface,
    card: theme.header,
    text: theme.onSurface,
  };
  return (
    <ThemeProvider value={{ ...base, colors }}>
      <StatusBar style={theme.dark || theme.header === theme.primary ? "light" : "dark"} />
      {/* Another course has other menus, so every screen is built again. */}
      <Stack key={opened} screenOptions={{ ...header, title: "" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="streak" options={{ headerShown: false, animation: "fade" }} />
      </Stack>
    </ThemeProvider>
  );
}
