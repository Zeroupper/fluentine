import { topics, type Skill } from "../core/answers";
import { examCheck, type Check } from "../core/check";
import type { Level } from "../core/level";
import { shuffle } from "../core/shuffle";
import { grammarTasks, type Task } from "../core/task";
import { courseSetting, setCourseSetting } from "../data/settings";
import { reviewStates } from "../data/reviews";
import { useApp } from "./app";
import { wordChoice } from "./cards";
import { pastExams } from "./exams";

const saved = (): Check[] =>
  JSON.parse(courseSetting(useApp.getState().db, "checks") ?? "[]") as Check[];

/** Every time the learner was tested, exams too, oldest first. */
export const allChecks = (): Check[] =>
  [...saved(), ...pastExams().map((e) => examCheck(e, e.at))].sort((a, b) => a.at - b.at);

export const saveCheck = (check: Check) =>
  setCourseSetting(useApp.getState().db, "checks", JSON.stringify([...saved(), check]));

/** Someone who has never done anything here, so there is no telling how good
 * they are. */
export function isNew(): boolean {
  const { answers, finishedLessons, stats, db } = useApp.getState();
  return (
    answers.length === 0 &&
    stats.activeDays.length === 0 &&
    finishedLessons.size === 0 &&
    reviewStates(db).length === 0 &&
    courseSetting(db, "level") === null &&
    allChecks().length === 0
  );
}

const counts = { words: 3, grammar: 3, listening: 2, speaking: 2 };

/** A short test of one level, from the course itself: it needs no key. */
export function checkTasks(level: Level, canSpeak: boolean): Task[] {
  const { book, grammar, course } = useApp.getState();
  const some = <T>(all: T[], count: number) => shuffle(all).slice(0, count);
  const as = (skill: Skill) => (task: Task): Task => ({ ...task, skill });

  const words = some(
    book.words.filter((w) => w.level === level),
    counts.words,
  ).map((w) => wordChoice({ wordId: w.id, direction: "toKnown" }));
  const rules = some(
    grammar.filter((l) => l.level === level),
    counts.grammar,
  ).flatMap((lesson) => grammarTasks(lesson, { failed: new Set(), known: new Set(), count: 1 }));
  const sentences = some(
    course.content().speakingSentences.filter((s) => s.level === level),
    counts.listening + counts.speaking,
  ).map((s) => ({ topic: topics.sentence + s.text, item: "", sentence: s.text }));

  return [
    ...words.map(as("words")),
    ...rules.map(as("grammar")),
    ...sentences
      .slice(0, counts.listening)
      .map((s): Task => ({ ...s, kind: "build", meaning: "", skill: "listening" })),
    ...(canSpeak
      ? sentences
          .slice(counts.listening)
          .map((s): Task => ({ ...s, kind: "say", skill: "speaking" }))
      : []),
  ];
}
