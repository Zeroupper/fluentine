import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { topics } from "../../core/answers";
import { levels } from "../../core/level";
import { findWeakSpots } from "../../core/weak-spots";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { Fill, Row } from "../../ui/card";
import { Icon } from "../../ui/icon";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function Grammar() {
  const theme = useTheme();
  const { grammar, finishedLessons, answers } = useApp();
  const weak = new Set(findWeakSpots(answers, Date.now()).map((s) => s.topic));
  return (
    <Screen>
      {levels.map((level) => {
        const lessons = grammar.filter((l) => l.level === level);
        if (lessons.length === 0) return null;
        return (
          <View key={level}>
            <Text variant="heading" color={theme.primary}>
              {level.toUpperCase()}
            </Text>
            {lessons.map(({ id, title, subtitle }) => {
              const done = finishedLessons.has(id);
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: "/grammar/[id]", params: { id } })}
                  android_ripple={{ color: `${theme.onSurface}22` }}
                  style={{ paddingVertical: 12 }}
                >
                  <Row gap={16}>
                    <Icon
                      name={done ? "check-circle" : "radio-button-unchecked"}
                      size={28}
                      color={done ? theme.primary : undefined}
                    />
                    <Fill>
                      <Text variant="title">{title}</Text>
                      <Text variant="small">{subtitle}</Text>
                      {weak.has(topics.grammar + id) && (
                        <Text variant="small" color={theme.error} style={{ fontWeight: "700" }}>
                          {tr("Needs work")}
                        </Text>
                      )}
                    </Fill>
                  </Row>
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </Screen>
  );
}
