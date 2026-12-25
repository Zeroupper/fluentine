import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { Nunito_900Black } from "@expo-google-fonts/nunito/900Black";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { WordSheet } from "../components/word-sheet";
import { scheduleReminders } from "../device/reminders";
import { useApp } from "../state/app";
import { touchWord } from "../state/shown-word";
import { useHeaderStyle } from "../ui/navigation";
import { useTheme } from "../ui/theme";

export default function App() {
  const theme = useTheme();
  const header = useHeaderStyle();
  const opened = useApp((s) => s.opened);

  useEffect(() => {
    scheduleReminders();
  }, [opened]);

  // Without them the phone's own font still works.
  const [loaded, failed] = useFonts({ Nunito_600SemiBold, Nunito_800ExtraBold, Nunito_900Black });
  if (!loaded && !failed) return null;

  const base = theme.dark ? DarkTheme : DefaultTheme;
  const colors = {
    ...base.colors,
    primary: theme.primary,
    background: theme.surface,
    card: theme.surface,
    text: theme.onSurface,
  };
  return (
    <ThemeProvider value={{ ...base, colors }}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }} onTouchStartCapture={() => touchWord("")}>
        {/* Another course has other menus, so every screen is built again. */}
        <Stack key={opened} screenOptions={{ ...header, title: "" }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="streak" options={{ headerShown: false, animation: "fade" }} />
        </Stack>
        <WordSheet />
      </View>
    </ThemeProvider>
  );
}
