import { buildLesson, type LessonPart } from "../core/lesson";
import { findWeakSpots, sentenceMistakes } from "../core/weak-spots";
import { courseSetting, parseTime, setCourseSetting } from "../data/settings";
import { useApp } from "./app";

const week = 7 * 24 * 60 * 60_000;

/** Made from the learner's own mistakes. */
export function personalLesson(): LessonPart[] {
  const { answers, db, course, book, grammar, hasKey } = useApp.getState();
  const now = Date.now();
  const fixedAt = parseTime(courseSetting(db, "sentences_fixed_at")) ?? 0;
  return buildLesson({
    spots: findWeakSpots(answers, now),
    ownSentences: hasKey ? sentenceMistakes(answers, Math.max(fixedAt, now - week)) : [],
    course,
    book,
    grammar,
  });
}

/** The pattern in the learner's sentences was practised with success, so only
 * later mistakes count. */
export const markSentencesFixed = () =>
  setCourseSetting(useApp.getState().db, "sentences_fixed_at", new Date().toISOString());
