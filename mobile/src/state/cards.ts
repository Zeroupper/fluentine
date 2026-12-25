import { router } from "expo-router";
import type { Grade } from "../core/check-answer";
import { levels, type Level } from "../core/level";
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
