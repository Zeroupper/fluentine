import { topics, type Skill } from "../core/answers";
import { examCheck, type Check } from "../core/check";
import type { Level } from "../core/level";
import { shuffle } from "../core/shuffle";
import { grammarTasks, type Task } from "../core/task";
import { courseSetting, setCourseSetting } from "../data/settings";
import { useApp } from "./app";
import { wordChoice, wordTask } from "./cards";
import { pastExams } from "./exams";

const saved = (): Check[] =>
  JSON.parse(courseSetting(useApp.getState().db, "checks") ?? "[]") as Check[];

/** Every time the learner was tested, exams too, oldest first. */
export const allChecks = (): Check[] =>
  [...saved(), ...pastExams().map((e) => examCheck(e, e.at))].sort((a, b) => a.at - b.at);

const week = 7 * 24 * 60 * 60_000;

const store = (checks: Check[]) =>
  setCourseSetting(useApp.getState().db, "checks", JSON.stringify(checks));

export const saveWeekly = (check: Check) => store([...saved(), { ...check, isWeekly: true }]);

/** The parts of one level check. Done again this soon, it corrects the last one
 * instead of being compared with it. */
export function saveLevelCheck(parts: Check[]) {
  const [{ at }] = parts;
  const kept = saved().filter((c) => c.isWeekly || c.at === at || at - c.at > week);
  store([...kept, ...parts]);
}

/** The tutor knows how good the learner is, so it can plan for them. */
export const isSetUp = () => allChecks().length > 0;

const counts = { recognised: 4, recalled: 4, grammar: 8, listening: 4, speaking: 2 };

/** A test of one level, from the course itself: it needs no key. */
export function checkTasks(level: Level, canSpeak: boolean): Task[] {
  const { book, grammar, course } = useApp.getState();
  const some = <T>(all: T[], count: number) => shuffle(all).slice(0, count);
  const as = (skill: Skill) => (task: Task): Task => ({ ...task, skill });

  const words = some(
    book.words.filter((w) => w.level === level),
    counts.recognised + counts.recalled,
  );
  // From as many lessons as there are questions.
  const rules = some(
    grammar.filter((l) => l.level === level),
    counts.grammar,
  ).flatMap((lesson) => grammarTasks(lesson, { failed: new Set(), known: new Set(), count: 1 }));
  const sentences = some(
    course.content().speakingSentences.filter((s) => s.level === level),
    counts.listening + counts.speaking,
  ).map((s) => ({ topic: topics.sentence + s.text, item: "", sentence: s.text }));

  return [
    ...words
      .slice(0, counts.recognised)
      .map((w) => wordChoice({ wordId: w.id, direction: "toKnown" }))
      .map(as("words")),
    ...words
      .slice(counts.recognised)
      .map((w) => wordTask({ wordId: w.id, direction: "toTarget" }))
      .map(as("words")),
    ...rules.map(as("grammar")),
    ...sentences
      .slice(0, counts.listening)
      .map((s): Task => ({ ...s, kind: "writeDown", skill: "listening" })),
    ...(canSpeak
      ? sentences
          .slice(counts.listening)
          .map((s): Task => ({ ...s, kind: "say", skill: "speaking" }))
      : []),
  ];
}
