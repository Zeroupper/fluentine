import { router } from "expo-router";
import type { Skill } from "../core/answers";
import { markExerciseDone } from "../data/settings";
import { scheduleReminders } from "../device/reminders";
import { refreshProgress, useApp } from "./app";
import { tickDay } from "./week";

/** Counts a finished exercise towards the streak, and celebrates the first one
 * of the day. Today gets its tick if this is what was planned for it, and so does
 * a grammar lesson. */
export function finishExercise(skill: Skill, lessonId?: string) {
  markExerciseDone(useApp.getState().db, lessonId);
  tickDay(skill);
  refreshProgress();
  scheduleReminders();
  if (useApp.getState().stats.exercisesToday === 1) router.push("/streak");
}
