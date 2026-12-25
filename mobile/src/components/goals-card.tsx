import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { tr } from "../languages/tr";
import { goals, saveGoals, shouldAskGoals } from "../state/goals";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Words } from "./words";

const read = () => (shouldAskGoals() ? { known: goals() } : undefined);

/** Asks now and then why the learner learns, and how much time they have. */
export function GoalsCard() {
  const [asked, setAsked] = useState(read);
  useFocusEffect(useCallback(() => setAsked(read()), []));
  if (!asked) return null;
  const { known } = asked;
  const change = () => router.push("/goals");
  return (
    <Card style={{ gap: 12 }}>
      <Words variant="heading">{known ? tr("Is this still right?") : tr("What do you learn for?")}</Words>
      <Words>
        {known
          ? `${known.why.map((w) => tr(w)).join(", ")} · ${tr("{0} minutes a day", known.minutes)}`
          : tr("Tell me why you learn and how much time you have, and I fit your lessons to it.")}
      </Words>
      {known ? (
        <>
          <Button
            label={tr("Yes, still right")}
            onPress={() => {
              saveGoals(known);
              setAsked(undefined);
            }}
          />
          <Button kind="outlined" label={tr("Change")} onPress={change} />
        </>
      ) : (
        <Button label={tr("Tell my tutor")} onPress={change} />
      )}
    </Card>
  );
}
