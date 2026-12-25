import { router } from "expo-router";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Words } from "./words";

/** In place of the plan for the week, until the tutor knows the learner. */
export const SetupCard = () => (
  <Card style={{ gap: 12 }}>
    <Words variant="heading">{tr("Get the most out of your tutor")}</Words>
    <Words>
      {tr("Tell it why you learn and show it how good you are. Then it plans every week for you, and you can see how you get better.")}
    </Words>
    <Button label={tr("Set up my tutor")} onPress={() => router.push({ pathname: "/goals", params: { setup: "1" } })} />
  </Card>
);
