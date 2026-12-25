import { topics } from "../core/answers";
import { buildLesson, type LessonPart } from "../core/lesson";
import { grammarTasks } from "../core/task";
import { findWeakSpots, sentenceMistakes } from "../core/weak-spots";
import type { GrammarLesson } from "../courses";
import { useApp } from "./app";

const week = 7 * 24 * 60 * 60_000;

/** Made from the learner's own mistakes. */
export function personalLesson(): LessonPart[] {
  const { answers, course, book, grammar, hasKey } = useApp.getState();
  const now = Date.now();
  return buildLesson({
    spots: findWeakSpots(answers, now),
    ownSentences: hasKey ? sentenceMistakes(answers, now - week) : [],
    course,
    book,
    grammar,
  });
}

/** The failed questions of a grammar lesson first, then new ones. */
export function grammarRound(lesson: GrammarLesson, count: number) {
  const failed = new Set<string>();
  const known = new Set<string>();
  for (const a of useApp.getState().answers) {
    if (a.topic !== topics.grammar + lesson.id) continue;
    if (a.fixedAt) continue;
    if (!a.right) {
      failed.add(a.item);
      known.delete(a.item);
    } else if (a.firstTry) {
      known.add(a.item);
      failed.delete(a.item);
    }
  }
  return grammarTasks(lesson, { failed, known, count });
}
