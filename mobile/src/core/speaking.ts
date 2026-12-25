import { levels, type Level } from "./level";

/** Where the learner is in the sentences of each level. Stored like this. */
export type SpeakingProgress = Record<Level, number> & { level: Level };

/** First-try successes in a row to go up a level. */
export const sentencesToPromote = 10;
export const failuresToSkip = 3;
export const failuresToDrop = 6;

export const levelAfter = (level: Level): Level | undefined => levels[levels.indexOf(level) + 1];
export const levelBefore = (level: Level): Level | undefined => levels[levels.indexOf(level) - 1];

export function readSpeakingProgress(saved: string | null): SpeakingProgress {
  let stored: Partial<Record<string, unknown>> = {};
  try {
    stored = JSON.parse(saved ?? "{}") ?? {};
  } catch {
    // Starts over.
  }
  const index = (level: Level) => Math.max(0, Math.trunc(Number(stored[level])) || 0);
  return {
    level: levels.find((l) => l === stored.level) ?? "a1",
    a1: index("a1"),
    a2: index("a2"),
    b1: index("b1"),
  };
}
