import { Text } from "./text";
import { useTheme } from "./theme";

export function useHeaderStyle() {
  const theme = useTheme();
  return {
    headerStyle: { backgroundColor: theme.surface },
    headerTintColor: theme.onSurface,
    // At one size, so that it always fits.
    headerTitle: ({ children }: { children: string }) => (
      <Text weight={900} numberOfLines={1} style={{ fontSize: 24, lineHeight: 32 }}>
        {children}
      </Text>
    ),
    headerShadowVisible: false,
  } as const;
}
