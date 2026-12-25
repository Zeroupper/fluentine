import * as Notifications from "expo-notifications";
import { addDays, dayOf } from "../core/days";
import { currentCourse } from "../courses";
import { exerciseTimes } from "../data/settings";
import { database } from "../data/database";
import { tr } from "../languages/tr";

const hour = 19;
/** Set again every time the app is used. */
const daysAhead = 14;
const channel = "daily_streak";

const messages = [
  "A few minutes today keeps your streak alive! 💪",
  "One round of flashcards and today is done. ✅",
  "Language learning is about consistency. Don’t skip today! 🔥",
  "Five minutes now beats an hour “tomorrow”. ⏱️",
  "Get one step closer to fluent {0} today. 🚀",
  "Your streak is waiting — come learn a little! 📚",
  "Small steps, big results. Start today’s round! 🌱",
];

/** Every evening from today, or from tomorrow when today is done or it is
 * already late. */
export function reminderTimes(now: number, lastExercise: number): number[] {
  const at = (day: number) => new Date(day).setHours(hour, 0, 0, 0);
  const today = dayOf(now);
  const first = lastExercise >= today || at(today) <= now ? 1 : 0;
  return Array.from({ length: daysAhead }, (_, i) => at(addDays(today, first + i)));
}

/** Replaces the reminders to keep the streak. Without permission there are
 * none, which must not disturb the learner. */
export async function scheduleReminders() {
  try {
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return;
    const course = currentCourse();
    await Notifications.setNotificationChannelAsync(channel, {
      name: tr("Daily reminder"),
      description: tr("Daily reminder to keep your learning streak"),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.cancelAllScheduledNotificationsAsync();
    const last = exerciseTimes(database(course)).reduce((a, b) => Math.max(a, b), 0);
    await Promise.all(
      reminderTimes(Date.now(), last).map((date) =>
        Notifications.scheduleNotificationAsync({
          content: {
            title: tr("Don’t break your streak! 🔥"),
            body: tr(
              messages[new Date(date).getDate() % messages.length],
              tr(course.target.name),
            ),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date,
            channelId: channel,
          },
        }),
      ),
    );
  } catch (e) {
    console.warn("Reminders:", e);
  }
}
