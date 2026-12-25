import { router } from "expo-router";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Text } from "../ui/text";

/** In place of the plan for the week, until the tutor knows the learner. */
export const SetupCard = () => (
  <Card style={{ gap: 12 }}>
    <Text variant="heading">{tr("Get the most out of your tutor")}</Text>
    <Text>
      {tr("Tell it why you learn and show it how good you are. Then it plans every week for you, and you can see how you get better.")}
    </Text>
    <Button label={tr("Set up my tutor")} onPress={() => router.push({ pathname: "/goals", params: { setup: "1" } })} />
  </Card>
);
