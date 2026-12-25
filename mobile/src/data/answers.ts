import type { SQLiteDatabase } from "expo-sqlite";
import { topics, type Answer, type Skill } from "../core/answers";
import { directionOf } from "../core/srs";
import type { WordBook } from "../core/word-book";

/** Older answers stay in the database but no longer shape the lessons. */
const window = 180 * 24 * 60 * 60_000;

type Row = {
  skill: Skill;
  topic: string;
  item: string;
  question: string;
  given: string;
  correct: string;
  note: string;
  is_right: number;
  first_try: number;
  answered_at: number;
  fixed_at: number | null;
};

/** Every recent answer given anywhere in the app, oldest first. */
export const recentAnswers = (db: SQLiteDatabase, book: WordBook, now = Date.now()): Answer[] =>
  db
    .getAllSync<Row>("SELECT * FROM answer_log WHERE answered_at >= ? ORDER BY answered_at, id", [
      now - window,
    ])
    .map(({ skill, topic, item, question, given, correct, note, ...r }) =>
      named(
        {
          skill,
          topic,
          item,
          question,
          given,
          correct,
          note,
          right: r.is_right === 1,
          firstTry: r.first_try === 1,
          at: r.answered_at,
          ...(r.fixed_at !== null && { fixedAt: r.fixed_at }),
        },
        book,
      ),
    )
    .filter((a) => a !== null);

/** Reviews from before this log existed only know their card, so their texts
 * come from the word list. Null when the word is gone. */
function named(a: Answer, book: WordBook): Answer | null {
  if (a.question || !a.topic.startsWith(topics.word)) return a;
  const [id, code] = a.topic.slice(topics.word.length).split(":");
  const word = book.byId(Number(id));
  if (!word) return null;
  const known = word.known.join(", ");
  return directionOf(code) === "toKnown"
    ? { ...a, question: word.target, correct: known }
    : { ...a, question: word.known[0], correct: word.target };
}

export function saveAnswer(db: SQLiteDatabase, a: Answer) {
  db.runSync(
    `INSERT INTO answer_log (skill, topic, item, question, given, correct, note,
       is_right, first_try, answered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      a.skill,
      a.topic,
      a.item,
      a.question,
      a.given,
      a.correct,
      a.note,
      a.right ? 1 : 0,
      a.firstTry ? 1 : 0,
      a.at,
    ],
  );
}

export const saveFixed = (db: SQLiteDatabase, a: Answer, now: number) =>
  db.runSync(
    `UPDATE answer_log SET fixed_at = ?
     WHERE is_right = 0 AND answered_at = ? AND topic = ? AND item = ? AND question = ?
       AND correct = ?`,
    [now, a.at, a.topic, a.item, a.question, a.correct],
  );
