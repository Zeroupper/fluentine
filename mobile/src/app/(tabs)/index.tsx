import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { AddKey } from "../../components/add-key";
import { Buddy } from "../../components/buddy";
import { ProgressCard } from "../../components/progress-card";
import { skillLabel } from "../../components/skills";
import { TroubleCard } from "../../components/trouble-card";
import { plannedLabel, startPlanned, WeekCard } from "../../components/week-card";
import { mistakeAreas } from "../../core/record";
import { tr } from "../../languages/tr";
import { refreshProgress, useApp } from "../../state/app";
import { isNew } from "../../state/checks";
import { mistakeToShow, todayLesson } from "../../state/today";
import { weekPlan } from "../../state/week";
import { Button } from "../../ui/button";
import { Bottom, Screen } from "../../ui/screen";

const twoWeeks = 14 * 24 * 60 * 60_000;

function read() {
  const { answers, hasKey } = useApp.getState();
  return {
    areas: mistakeAreas(answers, Date.now() - twoWeeks),
    mistake: mistakeToShow(hasKey ? undefined : todayLesson()),
    plan: weekPlan(),
  };
}

/** What goes wrong, how far the learner is, and one thing to do about it. */
export default function Home() {
  const [{ areas, mistake, plan }, setNext] = useState(read);
  const { week, planned, isDone } = plan;
  const isAsked = useRef(false);
  const hasKey = useApp((s) => s.hasKey);
  // The day may have changed since, and with it what is due.
  useFocusEffect(
    useCallback(() => {
      const refresh = () => {
        refreshProgress();
        setNext(read());
      };
      refresh();
      // Once, so that going back does not lead there again.
      if (!isAsked.current && isNew()) router.push("/level-check");
      isAsked.current = true;
      const opened = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => opened.remove();
    }, []),
  );
  return (
    <Screen>
      <WeekCard plan={plan} />
      <Buddy
        news={
          !isDone && areas.length > 0
            ? tr("{0} gives you the most trouble. Let’s work on it!", skillLabel(areas[0].skill))
            : undefined
        }
      />
      {areas.length > 0 && <TroubleCard areas={areas} mistake={mistake} />}
      <ProgressCard />
      {!hasKey && <AddKey about={tr("Your lessons are then written from your own mistakes")} />}
      <Bottom>
        <Button
          label={
            !week.seen
              ? tr("See my plan for the week")
              : isDone
                ? tr("One more lesson")
                : planned.skill === "lesson"
                  ? tr("Start lesson")
                  : tr("Start: {0}", plannedLabel(planned.skill))
          }
          onPress={() => {
            if (!week.seen) router.push("/week");
            else startPlanned(isDone ? "lesson" : planned.skill);
          }}
        />
      </Bottom>
    </Screen>
  );
}
