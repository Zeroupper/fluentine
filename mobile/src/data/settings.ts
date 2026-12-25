import type { SQLiteDatabase } from "expo-sqlite";
import { courses } from "../courses";
import { database } from "./database";

/** Of the whole app. They live in the first course's database, where they have
 * always been. */
type AppSetting = "course" | "ai_model" | "session_size" | "text_scale";

/** Of one course. */
type CourseSetting =
  | "level"
  | "card_direction"
  | "card_levels"
  | "speaking_progress"
  | "speaking_best"
  | "last_lesson"
  | "checks"
  | "week"
  | "goals";

export const defaultModel = "openai/gpt-6-luna";

/** Older versions stored their default just by tapping the field, so it counts
 * as unset. */
const oldDefaultModel = "anthropic/claude-haiku-4.5";

function read(db: SQLiteDatabase, key: string): string | null {
  return (
    db.getFirstSync<{ value: string | null }>("SELECT value FROM settings WHERE key = ?", [key])
      ?.value ?? null
  );
}

const write = (db: SQLiteDatabase, key: string, value: string) =>
  db.runSync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [key, value]);

export const appSetting = (key: AppSetting) => read(database(courses[0]), key);
export const setAppSetting = (key: AppSetting, value: string) =>
  write(database(courses[0]), key, value);

export const courseSetting = (db: SQLiteDatabase, key: CourseSetting) => read(db, key);
export const setCourseSetting = (db: SQLiteDatabase, key: CourseSetting, value: string) =>
  write(db, key, value);

export function aiModel(): string {
  const saved = appSetting("ai_model");
  return !saved || saved === oldDefaultModel ? defaultModel : saved;
}

/** Stored times are ISO texts, some in local time and with microseconds. */
export function parseTime(text: string | null): number | null {
  const ms = Date.parse(text?.replace(/(\.\d{3})\d+/, "$1") ?? "");
  return Number.isNaN(ms) ? null : ms;
}

const lessonDone = "grammar_done:";
const sessionDone = "session_done:";
const examAttempt = "exam_attempt:";

const values = (db: SQLiteDatabase, prefix: string) =>
  db.getAllSync<{ key: string; value: string }>(
    "SELECT key, value FROM settings WHERE substr(key, 1, ?) = ?",
    [prefix.length, prefix],
  );

export const finishedLessons = (db: SQLiteDatabase): Set<string> =>
  new Set(values(db, lessonDone).map((r) => r.key.slice(lessonDone.length)));

/** Counts a finished exercise: a half-done one does not move the streak. A
 * lesson finished for the first time also gets its tick. */
export function markExerciseDone(db: SQLiteDatabase, lessonId?: string) {
  const now = new Date().toISOString();
  // Either one records the day; both would count the exercise twice.
  const isNewLesson = lessonId !== undefined && !finishedLessons(db).has(lessonId);
  write(db, isNewLesson ? lessonDone + lessonId : sessionDone + now, now);
}

/** When each exercise was completed. The oldest lessons have no date. */
export const exerciseTimes = (db: SQLiteDatabase): number[] =>
  [...values(db, lessonDone), ...values(db, sessionDone)]
    .map((r) => (r.value === "1" ? null : parseTime(r.value)))
    .filter((t) => t !== null);

/** The whole marked paper, so it can be reopened. */
export const saveExam = (db: SQLiteDatabase, takenAt: string, paper: string) =>
  write(db, examAttempt + takenAt, paper);

export const savedExams = (db: SQLiteDatabase): string[] =>
  values(db, examAttempt).map((r) => r.value);
