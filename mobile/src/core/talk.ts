import type { Level } from "./level";

/** A conversation out loud that the AI leads. */
export type Talk = {
  title: string;
  /** Where the learner is and what they want there, in their own language. */
  situation: string;
  /** Who the AI plays, and what has to happen before it is over. */
  role: string;
  opening: string;
};

export type TalkLine = { by: "partner" | "learner"; text: string };

export type TalkMistake = {
  /** What the partner had said. */
  question: string;
  said: string;
  better: string;
  why: string;
};

export type TalkMarks = {
  level: Level;
  /** How well they do what that level asks for. */
  percent: number;
  summary: string;
  good: string;
  focus: string;
  mistakes: TalkMistake[];
};

export const talkSeconds = 180;
/** Less than this is no conversation. */
export const minTalkSeconds = 60;

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");

/** The ones about something that was really said. A recognizer writes no
 * punctuation or capitals, so those are no mistakes. */
export function realMistakes(
  found: Omit<TalkMistake, "question">[],
  lines: TalkLine[],
): TalkMistake[] {
  const real = found.flatMap((m) => {
    const said = words(m.said);
    if (!said || said === words(m.better)) return [];
    const i = lines.findIndex((l) => l.by === "learner" && ` ${words(l.text)} `.includes(` ${said} `));
    if (i < 0) return [];
    return [{ ...m, question: lines.slice(0, i).findLast((l) => l.by === "partner")?.text ?? "" }];
  });
  return real.filter((m, i) => real.findIndex((o) => words(o.said) === words(m.said)) === i);
}
