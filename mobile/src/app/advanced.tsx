import { router, Stack } from "expo-router";
import { useState } from "react";
import { aiModel, defaultModel, setAppSetting } from "../data/settings";
import { tr } from "../languages/tr";
import { Group, ListRow } from "../ui/list";
import { Screen } from "../ui/screen";
import { Input, Text } from "../ui/text";

export default function Advanced() {
  const [model, setModel] = useState(aiModel);
  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Advanced") }} />
      <Text variant="title">{tr("AI model")}</Text>
      <Input
        value={model}
        onChangeText={setModel}
        onEndEditing={() => setAppSetting("ai_model", model.trim())}
        autoCorrect={false}
        autoCapitalize="none"
        size={16}
      />
      <Text variant="small">{tr("e.g. {0}", defaultModel)}</Text>
      <Group>
        <ListRow
          icon="local-fire-department"
          hue="orange"
          title={tr("View streak screen")}
          onPress={() => router.push("/streak")}
        />
      </Group>
    </Screen>
  );
}
