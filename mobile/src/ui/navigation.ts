import { fonts } from "./text";
import { useTheme } from "./theme";

export function useHeaderStyle() {
  const theme = useTheme();
  return {
    headerStyle: { backgroundColor: theme.surface },
    headerTintColor: theme.onSurface,
    headerTitleStyle: { fontSize: 24, fontFamily: fonts[900] },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: "minimal",
  } as const;
}
