import { Stack } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { AnswerCard } from "../components/answer-card";
import { skillLabel } from "../components/skills";
import type { Skill } from "../core/answers";
import { dayOf } from "../core/days";
import { shortDate } from "../core/lesson";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Chips } from "../ui/choice";
import { Text } from "../ui/text";

/** Every wrong answer, newest first. */
export default function Mistakes() {
  const wrong = useApp((s) => s.answers)
    .filter((a) => !a.right)
    .reverse();
  const skills = [...new Set(wrong.map((a) => a.skill))];
  const [only, setOnly] = useState<Skill | null>(null);
  const shown = only ? wrong.filter((a) => a.skill === only) : wrong;
  return (
    <>
      <Stack.Screen options={{ title: tr("My mistakes") }} />
      <FlatList
        data={shown}
        keyExtractor={(a, i) => `${a.at}:${i}`}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text center>{tr("No mistakes yet.")}</Text>}
        ListHeaderComponent={
          wrong.length > 0 ? (
            <Chips<Skill | null>
              options={[
                { value: null, label: tr("All") },
                ...skills.map((value) => ({ value, label: skillLabel(value) })),
              ]}
              selected={[only]}
              onPress={setOnly}
            />
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const day = dayOf(item.at);
          const newDay = index === 0 || dayOf(shown[index - 1].at) !== day;
          return (
            <View>
              {newDay && (
                <Text variant="title" style={{ marginTop: 16 }}>
                  {day === dayOf(Date.now()) ? tr("Today") : shortDate(item.at)}
                </Text>
              )}
              <AnswerCard answer={item} note={item.note} showSkill />
            </View>
          );
        }}
      />
    </>
  );
}
