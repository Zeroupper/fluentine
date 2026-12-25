import type { SQLiteDatabase } from "expo-sqlite";
import { directionCode, directionOf, type ReviewState } from "../core/srs";

type StateRow = {
  word_id: number;
  direction: string;
  repetitions: number;
  ease_factor: number;
  interval_days: number;
  due_at: number | null;
  lapses: number;
  last_reviewed_at: number | null;
};

export const reviewStates = (db: SQLiteDatabase): ReviewState[] =>
  db.getAllSync<StateRow>("SELECT * FROM review_state").map((r) => ({
    wordId: r.word_id,
    direction: directionOf(r.direction),
    repetitions: r.repetitions,
    ease: r.ease_factor,
    intervalDays: r.interval_days,
    dueAt: r.due_at,
    lapses: r.lapses,
    lastReviewedAt: r.last_reviewed_at,
  }));

export function saveReview(db: SQLiteDatabase, s: ReviewState, quality: number) {
  const code = directionCode[s.direction];
  // Both or neither: a state without its log entry would skew the stats.
  db.withTransactionSync(() => {
    db.runSync(
      `INSERT OR REPLACE INTO review_state (word_id, direction, repetitions, ease_factor,
         interval_days, due_at, lapses, last_reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.wordId, code, s.repetitions, s.ease, s.intervalDays, s.dueAt, s.lapses, s.lastReviewedAt],
    );
    db.runSync(
      "INSERT INTO review_log (word_id, direction, reviewed_at, quality) VALUES (?, ?, ?, ?)",
      [s.wordId, code, s.lastReviewedAt, quality],
    );
  });
}

/** Per word: how often it was right on the first try, and when it first was.
 * Older versions logged quality 3 for right only after a miss. */
export const correctAnswers = (db: SQLiteDatabase) =>
  db.getAllSync<{ wordId: number; count: number; firstAt: number }>(
    `SELECT word_id wordId, COUNT(*) count, MIN(reviewed_at) firstAt
     FROM review_log WHERE quality >= 4 GROUP BY word_id`,
  );

/** In how many sessions each card was missed. */
export const missCounts = (db: SQLiteDatabase) =>
  db
    .getAllSync<{ wordId: number; direction: string; count: number }>(
      `SELECT word_id wordId, direction, COUNT(*) count
       FROM review_log WHERE quality < 4 GROUP BY word_id, direction`,
    )
    .map((r) => ({ ...r, direction: directionOf(r.direction) }));

/** Words missed on the first try, the latest first. */
export const missedWordIds = (db: SQLiteDatabase, limit: number): number[] =>
  db
    .getAllSync<{ id: number }>(
      `SELECT word_id id FROM review_log WHERE quality < 4
       GROUP BY word_id ORDER BY MAX(reviewed_at) DESC LIMIT ?`,
      [limit],
    )
    .map((r) => r.id);

export const reviewTimes = (db: SQLiteDatabase): number[] =>
  db.getAllSync<{ at: number }>("SELECT reviewed_at at FROM review_log").map((r) => r.at);
