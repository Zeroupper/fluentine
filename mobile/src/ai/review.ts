import type { Skill } from "../core/answers";
import { planSkills } from "../core/check";
import type { Review } from "../core/week";
import { chat, list, object, oneOf, text } from "./chat";
import { names, teacher } from "./names";

type Planned = Review & { focus: Skill[] };

/** The tutor's talk at the start of a week. */
export async function weekReview(record: string): Promise<Planned> {
  const { target, known } = names();
  const planned = await chat<Planned>({
    name: "week_review",
    system: `${teacher()} You are this student's personal tutor, and a new week starts. You get their record: tests, practice and open mistakes. Look back with them and plan the week. Every text is in simple ${known}, said to the student, warm and concrete, 1-3 short sentences.
- "summary": how good they are now and how last week went.
- "better": what got better, with the numbers from the record that show it. With only one test there is nothing to compare yet: say what already works instead.
- "missing": the one or two things that hold them back most. Quote one of their own mistakes and its correction in ${target}, if there is one.
- "plan": what you will work on together this week, and why. Fit it to what they learn for and the time they have, if the record says so.
- "tip": one practical way to get better at exactly this, and an honest word of encouragement.
- "focus": the two different skills that get a day of their own, the most needed first.
The scores in the record are percentages at a level; the same percentage at a higher level is better. A few questions are a rough measure, so do not make much of a small change. Never invent a mistake, a number or progress that the record does not show, and never scold. Return JSON only.`,
    user: record,
    schema: object({
      summary: text,
      better: text,
      missing: text,
      plan: text,
      tip: text,
      focus: list(oneOf(planSkills)),
    }),
    maxTokens: 1536,
    timeoutMs: 40_000,
  });
  return { ...planned, focus: [...new Set(planned.focus)].slice(0, 2) };
}
