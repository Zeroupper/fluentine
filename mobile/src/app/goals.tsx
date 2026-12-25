import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Mascot } from "../components/mascot";
import { Words } from "../components/words";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { dailyMinutes, goals, reasons, saveGoals, type Reason } from "../state/goals";
import { Button } from "../ui/button";
import { Chips } from "../ui/choice";
import { Bottom, Screen } from "../ui/screen";

type Params = {
  /** The first step of the setup, with the level check next. */
  setup?: string;
};

export default function GoalsScreen() {
  const { setup } = useLocalSearchParams<Params>();
  const language = tr(useApp((s) => s.course).target.name);
  const [known] = useState(goals);
  const [why, setWhy] = useState<Reason[]>(known?.why ?? []);
  const [minutes, setMinutes] = useState(known?.minutes);

  function save() {
    if (!minutes) return;
    saveGoals({ why, minutes });
    if (setup) router.replace("/level-check");
    else router.back();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Your goals") }} />
      <View style={{ alignItems: "center" }}>
        <Mascot pose="waving" scarf={false} size={130} playing />
      </View>
      <Words variant="heading">{tr("Why are you learning {0}?", language)}</Words>
      <Words>{tr("Pick all that fit. Your lessons and conversations will be about them.")}</Words>
      <Chips
        options={reasons.map((value) => ({ value, label: tr(value) }))}
        selected={why}
        onPress={(r) => setWhy(why.includes(r) ? why.filter((w) => w !== r) : [...why, r])}
      />
      <Words variant="heading" style={{ marginTop: 12 }}>
        {tr("How much time do you have a day?")}
      </Words>
      <Chips
        options={dailyMinutes.map((value) => ({ value, label: tr("{0} minutes", value) }))}
        selected={minutes ? [minutes] : []}
        onPress={setMinutes}
      />
      <Bottom>
        <Button
          label={setup ? tr("Next") : tr("Save")}
          disabled={why.length === 0 || !minutes}
          onPress={save}
        />
      </Bottom>
    </Screen>
  );
}
