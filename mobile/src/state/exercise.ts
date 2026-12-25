import { router } from "expo-router";
import { markExerciseDone } from "../data/settings";
import { scheduleReminders } from "../device/reminders";
import { refreshProgress, useApp } from "./app";

/** Counts a finished exercise towards the streak, and celebrates the first one
 * of the day. A grammar lesson also gets its tick. */
export function finishExercise(lessonId?: string) {
  markExerciseDone(useApp.getState().db, lessonId);
  refreshProgress();
  scheduleReminders();
  if (useApp.getState().stats.exercisesToday === 1) router.push("/streak");
}
