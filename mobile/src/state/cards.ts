import { router } from "expo-router";
import type { Grade } from "../core/check-answer";
import { levels, type Level } from "../core/level";
import { topics } from "../core/answers";
import { promptFor } from "../core/prompt";
import { shuffle } from "../core/shuffle";
import type { ChoiceTask, WordTask } from "../core/task";
import { buildSession, cardKey, type Card } from "../core/session";
import { applyReview, directionOf, newState, quality, type Direction } from "../core/srs";
import { reviewStates, saveReview } from "../data/reviews";
import { appSetting, courseSetting, setCourseSetting } from "../data/settings";
import { toast } from "../device/dialogs";
import { tr } from "../languages/tr";
import { useApp } from "./app";

const directions = {
  toKnown: ["toKnown"],
  toTarget: ["toTarget"],
  mixed: ["toKnown", "toTarget"],
} satisfies Record<string, Direction[]>;

/** Which cards to practise, remembered between sessions. */
export type CardChoice = { answerIn: keyof typeof directions; levels: Level[] };

export const defaultSessionSize = 20;
export const sessionSize = () => Number(appSetting("session_size")) || defaultSessionSize;

export function cardChoice(): CardChoice {
  const { db, level } = useApp.getState();
  const answerIn = courseSetting(db, "card_direction");
  const chosen = courseSetting(db, "card_levels")?.split(",");
  return {
    answerIn: answerIn === "toTarget" || answerIn === "mixed" ? answerIn : "toKnown",
    levels: chosen ? levels.filter((l) => chosen.includes(l)) : [level],
  };
}

export function saveCardChoice(choice: CardChoice) {
  const { db } = useApp.getState();
  setCourseSetting(db, "card_direction", choice.answerIn);
  setCourseSetting(db, "card_levels", choice.levels.join(","));
}

export function sessionCards(choice: CardChoice): Card[] {
  const { db, book } = useApp.getState();
  return buildSession({
    words: book.words.filter((w) => choice.levels.includes(w.level)),
    directions: directions[choice.answerIn],
    states: reviewStates(db),
    size: sessionSize(),
    now: Date.now(),
  });
}

export function promptOf({ wordId, direction }: Card) {
  const { book, course } = useApp.getState();
  return promptFor(book.byId(wordId)!, direction, { course, book });
}

export const wordTask = (card: Card): WordTask => ({
  kind: "word",
  topic: topics.word + cardKey(card),
  item: "",
  prompt: promptOf(card),
});

/** Its meaning to pick out of three. */
export function wordChoice(card: Card): ChoiceTask {
  const { word, question, answer, accepted, answerLanguage } = promptOf(card);
  const others = shuffle(
    useApp
      .getState()
      .book.words.filter(
        (w) =>
          w.level === word.level &&
          w.pos === word.pos &&
          !w.known.some((k) => word.known.includes(k)) &&
          !accepted.includes(w.target),
      ),
  )
    .slice(0, 2)
    .map((w) => promptOf({ wordId: w.id, direction: card.direction }).answer);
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
}

const qualities = { correct: quality.correct, almost: quality.accentOnly, wrong: quality.wrong };

/** Schedules the card by how the first answer to it went. */
export function saveFirstTry(card: Card, grade: Grade) {
  const { db } = useApp.getState();
  const state =
    reviewStates(db).find((s) => cardKey(s) === cardKey(card)) ??
    newState(card.wordId, card.direction);
  saveReview(db, applyReview(state, qualities[grade], Date.now()), qualities[grade]);
}

export function startCards(choice: CardChoice) {
  const cards = sessionCards(choice);
  if (cards.length === 0) toast(tr("No cards to practise with these settings."));
  else router.push({ pathname: "/study", params: { cards: writeCards(cards) } });
}

export const writeCards = (cards: Card[]) => cards.map(cardKey).join(",");
export const readCards = (text: string): Card[] =>
  text.split(",").map((key) => {
    const [id, code] = key.split(":");
    return { wordId: Number(id), direction: directionOf(code) };
  });
