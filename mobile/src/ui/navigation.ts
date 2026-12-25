import { useTheme } from "./theme";

export function useHeaderStyle() {
  const theme = useTheme();
  return {
    headerStyle: { backgroundColor: theme.header },
    headerTintColor: theme.onHeader,
    headerTitleStyle: { fontSize: 22, fontWeight: "700" },
    headerShadowVisible: false,
  } as const;
}
