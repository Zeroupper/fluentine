import { useState } from "react";
import { tr } from "../languages/tr";
import { Card } from "../ui/card";
import { Tabs } from "../ui/tabs";
import { HistoryChart } from "./history-chart";
import { WordStrength } from "./word-strength";

export function ProgressCard() {
  const [tab, setTab] = useState<"overall" | "strength">("overall");
  return (
    <Card style={{ gap: 14 }}>
      <Tabs
        options={[
          { value: "overall", label: tr("Overall") },
          { value: "strength", label: tr("Word strength") },
        ]}
        selected={tab}
        onSelect={setTab}
      />
      {tab === "overall" ? <HistoryChart /> : <WordStrength />}
    </Card>
  );
}
