import { router } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { Pressable } from "react-native";
import { toast } from "../../device/dialogs";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { Row } from "../../ui/card";
import { Icon, IconButton, type IconName } from "../../ui/icon";
import { useHeaderStyle } from "../../ui/navigation";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: unknown }) => (
    <Icon name={icon} size={28} color={color as string} />
  ),
});

export default function TabsLayout() {
  const theme = useTheme();
  const header = useHeaderStyle();
  return (
    <Tabs
      screenOptions={{
        ...header,
        headerRight: () => <Counters />,
        tabBarStyle: { backgroundColor: theme.tabBar, borderTopWidth: 0 },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.onSurfaceVariant,
        tabBarLabelStyle: { fontSize: 13, fontWeight: "600" },
        tabBarAllowFontScaling: false,
      }}
    >
      <Tabs.Screen name="index" options={tab(tr("Home"), "home")} />
      <Tabs.Screen name="cards" options={tab(tr("Cards"), "style")} />
      <Tabs.Screen name="grammar" options={tab(tr("Grammar"), "school")} />
      <Tabs.Screen name="practice" options={tab(tr("Practice"), "forum")} />
    </Tabs>
  );
}

function Counters() {
  const { onHeader, dark } = useTheme();
  const { streak, learned, hearts, wordsToNextHeart } = useApp((s) => s.stats);
  return (
    <Row gap={0} style={{ paddingRight: 6 }}>
      <Counter
        icon="local-fire-department"
        color={streak > 0 ? "#ff5722" : "#9e9e9e"}
        value={streak}
        label={tr("Streak (days)")}
      />
      <Counter
        icon="menu-book"
        color={dark ? "#64b5f6" : "#1976d2"}
        value={learned}
        label={tr("Words learned")}
      />
      <Counter
        icon="favorite"
        color={hearts > 0 ? "#f44336" : "#9e9e9e"}
        value={hearts}
        label={
          wordsToNextHeart === 0
            ? tr("Hearts — each missed day costs one")
            : tr("Hearts — words to the next one: {0}", wordsToNextHeart)
        }
      />
      <IconButton
        name="settings"
        color={onHeader}
        label={tr("Settings")}
        onPress={() => router.push("/settings")}
      />
    </Row>
  );
}

type CounterProps = { icon: IconName; color: string; value: number; label: string };

/** Says what it counts when tapped. */
function Counter({ icon, color, value, label }: CounterProps) {
  const { surface } = useTheme();
  return (
    <Pressable
      accessibilityLabel={`${label}: ${value}`}
      hitSlop={6}
      onPress={() => toast(label)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
        marginHorizontal: 3,
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: surface,
      }}
    >
      <Icon name={icon} size={18} color={color} />
      <Text allowFontScaling={false} style={{ fontSize: 15, fontWeight: "700", color }}>
        {value}
      </Text>
    </Pressable>
  );
}
