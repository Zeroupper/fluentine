import { tutorLesson, type TutorLesson } from "../ai/tutor";
import { isLearned, taskId, topics, type Answer } from "../core/answers";
import { buildLesson } from "../core/lesson";
import { promptFor } from "../core/prompt";
import { openMistakes, quotableMistake, studentRecord } from "../core/record";
import { cardKey, type Card } from "../core/session";
import { shuffle } from "../core/shuffle";
import type { ChoiceTask, Task, WordTask } from "../core/task";
import { findWeakSpots } from "../core/weak-spots";
import { reviewStates } from "../data/reviews";
import { courseSetting, setCourseSetting } from "../data/settings";
import { tr } from "../languages/tr";
import { fixMistakes, useApp } from "./app";
import { cardChoice, sessionCards } from "./cards";
import { grammarRound } from "./lesson";

const newWords = 3;
const reviews = 4;
const mistakes = 3;
const grammarQuestions = 2;
const sentences = 2;
const mistakesToRead = 30;
const week = 7 * 24 * 60 * 60_000;

/** The one lesson to do next. What the tutor wrote comes first, then the words
 * that went wrong or are due, and a few new ones. Without a tutor, grammar and
 * listening take its place. */
export function todayLesson(tutor?: Pick<TutorLesson, "tasks">) {
  const { answers, db, course, book, grammar, level, finishedLessons } = useApp.getState();

  const fixes = buildLesson({
    spots: findWeakSpots(answers, Date.now()),
    ownSentences: [],
    course,
    book,
    grammar,
  })
    .flatMap((part) => part.tasks)
    // The tutor covers the rest itself.
    .filter((t) => !tutor || t.kind === "word")
    .slice(0, mistakes);
  const fixed = new Set(fixes.map((t) => t.topic));

  const started = new Set(reviewStates(db).map(cardKey));
  const cards = sessionCards(cardChoice());
  const others = cards.filter((c) => !fixed.has(topics.word + cardKey(c)));
  const due = others.filter((c) => started.has(cardKey(c))).slice(0, reviews);
  const fresh = others.filter((c) => !started.has(cardKey(c))).slice(0, newWords);

  const prompt = (c: Card) => promptFor(book.byId(c.wordId)!, c.direction, { course, book });
  const recall = (card: Card): WordTask => ({
    kind: "word",
    topic: topics.word + cardKey(card),
    item: "",
    card,
    prompt: prompt(card),
  });
  /** A new word is picked out of three before it is asked from memory. */
  const meet = (card: Card): ChoiceTask => {
    const { word, question, answer, accepted, answerLanguage } = prompt(card);
    const others = shuffle(
      book.words.filter(
        (w) =>
          w.level === word.level &&
          w.pos === word.pos &&
          !w.known.some((k) => word.known.includes(k)) &&
          !accepted.includes(w.target),
      ),
    )
      .slice(0, 2)
      .map((w) => prompt({ wordId: w.id, direction: card.direction }).answer);
    const options = shuffle([answer, ...others]);
    return {
      kind: "choice",
      topic: topics.word + cardKey(card),
      item: "",
      instruction: tr("What is this in {0}?", tr(answerLanguage.name)),
      question,
      options,
      correctIndex: options.indexOf(answer),
      explanation: `${question} = ${answer}`,
    };
  };

  const right = new Set(answers.filter((a) => a.right).map((a) => `${a.topic} ${a.item}`));
  const next = grammar.find(
    (l) =>
      !finishedLessons.has(l.id) &&
      !fixed.has(topics.grammar + l.id) &&
      l.exercises.some((_, i) => !right.has(`${topics.grammar + l.id} ${i}`)),
  );

  const heard = shuffle(
    course
      .content()
      .speakingSentences.filter(
        (s) =>
          s.level === level &&
          !fixed.has(topics.sentence + s.text) &&
          !right.has(`${topics.sentence + s.text} `),
      ),
  )
    .slice(0, sentences)
    .map((s): Task => ({
      kind: "build",
      topic: topics.sentence + s.text,
      item: "",
      sentence: s.text,
      meaning: "",
    }));

  return {
    tasks: [
      ...(tutor?.tasks ?? []),
      ...fresh.map(meet),
      ...shuffle<Task>([
        ...fresh.map(recall),
        ...due.map(recall),
        ...(!tutor && next ? grammarRound(next, grammarQuestions) : []),
        ...(tutor ? [] : heard),
        // A fix that is also a card moves it on, or it would stay due.
        ...fixes.map((t) => ({
          ...t,
          card: cards.find((c) => topics.word + cardKey(c) === t.topic),
        })),
      ]),
    ],
    newWords: fresh.length,
    reviews: due.length,
    mistakes: fixes.length,
  };
}

/** The tutor's lesson, with the mistakes it is meant to fix. */
export type WrittenLesson = TutorLesson & { fixes: Answer[] };

export async function writeLesson(): Promise<WrittenLesson> {
  const { answers, level } = useApp.getState();
  const mistakes = openMistakes(answers).slice(0, mistakesToRead);
  const shown = mistakeToShow();
  const lesson = await tutorLesson(studentRecord({ answers, mistakes, shown, level }, Date.now()));
  const fixes = [shown?.mistake, ...lesson.mistakes.map((i) => mistakes[i])].filter(
    (a) => a !== undefined,
  );
  return { ...lesson, fixes };
}

/** Keeps the score. Returns whether what the tutor taught is learned now, which
 * fixes the mistakes behind it. */
export function finishLesson(tasks: Task[], right: Task[], tutor?: WrittenLesson): boolean {
  const last: LastLesson = {
    endedAt: Date.now(),
    right: right.length,
    total: tasks.length,
    title: tutor?.title,
  };
  setCourseSetting(useApp.getState().db, "last_lesson", JSON.stringify(last));
  if (!tutor) return false;
  const taught = new Set(tutor.tasks);
  if (!isLearned(right.filter((t) => taught.has(t)).length, taught.size)) return false;
  const fixed = new Set(tutor.fixes.map(taskId));
  const topic = tutor.tasks[0].topic;
  fixMistakes((a) => a.topic === topic || fixed.has(taskId(a)));
  return true;
}

export type LastLesson = {
  endedAt: number;
  right: number;
  total: number;
  /** What the tutor taught. */
  title?: string;
};

export function lastLesson(): LastLesson | undefined {
  const saved = courseSetting(useApp.getState().db, "last_lesson");
  return saved ? JSON.parse(saved) : undefined;
}

/** The mistake the home page brings up: one that `tasks` ask again, or without
 * them, one with a rule behind it for the tutor to teach. */
export function mistakeToShow(tasks?: Task[]) {
  const asked = tasks && new Set(tasks.map((t) => `${t.topic} ${t.item}`));
  return quotableMistake(useApp.getState().answers, Date.now() - week, (a) =>
    asked ? asked.has(`${a.topic} ${a.item}`) : !a.topic.startsWith(topics.word),
  );
}
