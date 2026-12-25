import { Tabs } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { skillIcons } from "../../components/skills";
import { toast } from "../../device/dialogs";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { showTouchedWord } from "../../state/shown-word";
import { Row } from "../../ui/card";
import { Icon, type IconName } from "../../ui/icon";
import { Pressable } from "../../ui/pressable";
import { HeldBy, Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: unknown }) => (
    <Icon name={icon} size={28} color={color as string} />
  ),
  // At one size, so that all of them fit.
  tabBarLabel: ({ color }: { color: unknown }) => (
    <HeldBy value="button">
      <Text
        weight={800}
        numberOfLines={1}
        color={color as string}
        style={{ fontSize: 13, lineHeight: 18 }}
      >
        {title}
      </Text>
    </HeldBy>
  ),
});

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenListeners={{ tabLongPress: () => void showTouchedWord() }}
      screenOptions={{
        header: () => <Counters />,
        tabBarStyle: { backgroundColor: theme.card, borderTopWidth: 0 },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.onSurfaceVariant,
      }}
    >
      <Tabs.Screen name="index" options={tab(tr("Home"), "home")} />
      <Tabs.Screen name="practice" options={tab(tr("Practice"), "forum")} />
      <Tabs.Screen name="grammar" options={tab(tr("Grammar"), skillIcons.grammar)} />
      <Tabs.Screen name="exam" options={tab(tr("Exam"), skillIcons.exam)} />
      <Tabs.Screen name="profile" options={tab(tr("Profile"), "person")} />
    </Tabs>
  );
}

/** Bright enough to read on a dark screen. */
const bright = { orange: "#ff9f1c", coral: "#ff5d73", blue: "#38b6ff" };

function Counters() {
  const { surface, dark, hues, onSurfaceVariant } = useTheme();
  const { streak, learned, hearts, wordsToNextHeart } = useApp((s) => s.stats);
  const insets = useSafeAreaInsets();
  const colors = dark ? bright : hues;
  return (
    <Row
      gap={0}
      style={{
        justifyContent: "space-between",
        paddingTop: insets.top + 6,
        paddingBottom: 6,
        paddingHorizontal: 20,
        backgroundColor: surface,
      }}
    >
      <Counter
        icon="local-fire-department"
        color={streak > 0 ? colors.orange : onSurfaceVariant}
        value={streak}
        label={tr("Streak (days)")}
      />
      <Counter
        icon="favorite"
        color={hearts > 0 ? colors.coral : onSurfaceVariant}
        value={hearts}
        label={
          wordsToNextHeart === 0
            ? tr("Hearts — each missed day costs one")
            : tr("Hearts — words to the next one: {0}", wordsToNextHeart)
        }
      />
      <Counter
        icon="menu-book"
        color={colors.blue}
        value={learned}
        label={tr("Words learned")}
      />
    </Row>
  );
}

type CounterProps = { icon: IconName; color: string; value: number; label: string };

/** Says what it counts when tapped. */
const Counter = ({ icon, color, value, label }: CounterProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${label}: ${value}`}
    hitSlop={10}
    onPress={() => toast(label)}
  >
    <Row gap={5}>
      <Icon name={icon} size={26} color={color} />
      {/* At one size, so that the row always fits. */}
      <Text weight={900} color={color} style={{ fontSize: 24, lineHeight: 32 }}>
        {value}
      </Text>
    </Row>
  </Pressable>
);
