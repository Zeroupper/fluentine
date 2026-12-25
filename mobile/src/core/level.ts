export const levels = ["a1", "a2", "b1"] as const;
export type Level = (typeof levels)[number];
