import type { Course, GrammarLesson, GrammarSection } from "../courses";
import { tr } from "../languages/tr";
import { topics, type Answer, type Skill } from "./answers";
import { promptFor } from "./prompt";
import { directionOf } from "./srs";
import { grammarTasks, type Task, type WordTask } from "./task";
import type { WeakSpot } from "./weak-spots";
import type { WordBook } from "./word-book";

/** One subject of a personal lesson: why it is there, the rule if it has one,
 * and the practice. */
export type LessonPart = {
  skill: Skill;
  title: string;
  about: string;
  /** The learner's own mistakes it is made from, and why each was picked. */
  points: { miss: Answer; reason: string }[];
  rules: GrammarSection[];
  /** Empty when the AI still has to write them, from `points`. */
  tasks: Task[];
};

const maxWords = 6;
const maxGrammar = 2;
const maxSentences = 4;
const maxOwnSentences = 12;

type LessonSource = {
  spots: WeakSpot[];
  /** For the AI to find the pattern in; pass none without an API key. */
  ownSentences: Answer[];
  course: Course;
  book: WordBook;
  grammar: GrammarLesson[];
};

/** The lesson for the most persistent weak spots. */
export function buildLesson({ spots, ownSentences, course, book, grammar }: LessonSource) {
  const top = (prefix: string, max: number) =>
    spots.filter((s) => s.topic.startsWith(prefix)).slice(0, max);
  const points = (picked: WeakSpot[]) =>
    picked.map((s) => ({ miss: s.misses[0], reason: reasonFor(s) }));
  const parts: LessonPart[] = [];

  const words = top(topics.word, maxWords);
  const wordTasks = words.map((s) => wordTask(s, course, book)).filter((t) => t !== null);
  if (wordTasks.length > 0) {
    const slipped = words.filter((s) => s.knownOn !== null).length;
    parts.push({
      skill: "words",
      title: wordTasks.length === 1 ? tr("1 word") : tr("{0} words", wordTasks.length),
      about:
        slipped === 0
          ? tr("These words keep going wrong. Look at them once, then try from memory.")
          : slipped === words.length
            ? tr("You already knew these. Look at them once, then try from memory.")
            : tr(
                "You already knew {0} of these. Look at them once, then try from memory.",
                slipped,
              ),
      points: points(words),
      rules: [],
      tasks: wordTasks,
    });
  }

  for (const spot of top(topics.grammar, maxGrammar)) {
    const lesson = grammar.find((l) => topics.grammar + l.id === spot.topic);
    if (!lesson) continue;
    parts.push({
      skill: "grammar",
      title: lesson.title,
      about: tr("{0} Read the rule again, then practise it.", reasonFor(spot)),
      points: spot.misses.slice(0, 3).map((miss) => ({ miss, reason: miss.note })),
      rules: lesson.sections,
      tasks: grammarTasks(lesson, {
        failed: new Set(spot.misses.map((m) => m.item)),
        known: new Set(),
        count: 6,
      }),
    });
  }

  const sentences = top(topics.sentence, maxSentences);
  if (sentences.length > 0) {
    parts.push({
      skill: "speaking",
      title: sentences.length === 1 ? tr("1 sentence") : tr("{0} sentences", sentences.length),
      about: tr("These did not come out right when you said or built them."),
      points: points(sentences),
      rules: [],
      tasks: sentences.map(({ topic, misses: [miss] }) => ({
        kind: "build",
        topic,
        item: "",
        sentence: miss.correct,
        meaning: miss.skill === "rolePlay" ? miss.question : "",
      })),
    });
  }

  if (ownSentences.length > 0) {
    parts.push({
      skill: "writing",
      title: tr("Your own sentences"),
      about: tr(
        "The AI looks for what your mistakes in writing and exams have in common, and makes practice for it.",
      ),
      points: ownSentences
        .slice(-maxOwnSentences)
        .reverse()
        .map((miss) => ({ miss, reason: miss.note })),
      rules: [],
      tasks: [],
    });
  }
  return parts;
}

function wordTask({ topic }: WeakSpot, course: Course, book: WordBook): WordTask | null {
  const [id, code] = topic.slice(topics.word.length).split(":");
  const word = book.byId(Number(id));
  if (!word) return null;
  const prompt = promptFor(word, directionOf(code), { course, book });
  return { kind: "word", topic, item: "", prompt };
}

function reasonFor({ knownOn, badDays }: WeakSpot): string {
  const again = badDays > 1;
  if (knownOn === null) {
    return again ? tr("Wrong on {0} different days.", badDays) : tr("New mistake.");
  }
  const day = shortDate(knownOn);
  return again
    ? tr("You knew this on {0}. Wrong on {1} different days.", day, badDays)
    : tr("You knew this on {0}, then it slipped.", day);
}

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export function shortDate(at: number): string {
  const date = new Date(at);
  return tr("{0} {1}", date.getDate(), tr(months[date.getMonth()]));
}
