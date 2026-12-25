import { taskId, topics, type Answer, type Skill } from "./answers";
import { dayOf } from "./days";
import type { Section } from "./exam";
import type { Level } from "./level";
import { firstTryScore } from "./weak-spots";

const maxQuote = 60;
const day = 24 * 60 * 60_000;
const scored = 30 * day;

/** A task that went wrong, and from when until when it was not put right. */
export type OpenSpan = { mistake: Answer; from: number; to: number };

/** A mistake is put right by a right first try, or by a lesson about it that
 * went well. `answers` are oldest first. */
export function openSpans(answers: Answer[]): OpenSpan[] {
  const spans: OpenSpan[] = [];
  const latest = new Map<string, OpenSpan>();
  for (const a of answers) {
    const id = taskId(a);
    const span = latest.get(id);
    const isOpen = span !== undefined && span.to > a.at;
    if (a.right) {
      if (isOpen && a.firstTry) span.to = a.at;
      continue;
    }
    const to = a.fixedAt ?? Infinity;
    if (isOpen) {
      Object.assign(span, { mistake: a, to });
    } else {
      const next = { mistake: a, from: a.at, to };
      spans.push(next);
      latest.set(id, next);
    }
  }
  return spans;
}

/** What still goes wrong, newest first, each task once. */
export const openMistakes = (answers: Answer[]): Answer[] =>
  openSpans(answers)
    .filter((s) => s.to === Infinity)
    .map((s) => s.mistake)
    .sort((a, b) => b.at - a.at);

/** Asked about a text, so without it the question says nothing, and it is never
 * asked again. */
export const isAboutText = (a: Answer) => /^(exam:)?(reading|listening)$/.test(a.topic);

export type MistakeArea = { skill: Skill; count: number };

export const sectionSkills: Record<Section, Skill> = {
  speaking: "speaking",
  grammar: "grammar",
  vocabulary: "words",
  reading: "reading",
  listening: "listening",
  writing: "writing",
};

/** What a mistake was in. Lessons and exams mix all of them. */
export function skillOf({ skill, topic }: Answer): Skill {
  if (skill === "exam") return sectionSkills[topic.slice("exam:".length) as Section] ?? skill;
  if (skill !== "lesson") return skill;
  if (topic.startsWith(topics.word)) return "words";
  return topic.startsWith(topics.sentence) ? "speaking" : "grammar";
}

/** Where the open mistakes since then are, most first. */
export function mistakeAreas(answers: Answer[], since: number): MistakeArea[] {
  const counts = new Map<Skill, number>();
  for (const a of openMistakes(answers)) {
    if (a.at >= since) counts.set(skillOf(a), (counts.get(skillOf(a)) ?? 0) + 1);
  }
  return [...counts]
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count);
}

/** A mistake as it is quoted to the learner. */
export type Quote = { mistake: Answer; given: string; correct: string };

/** The newest open mistake that says something when quoted back, with the gap
 * of its question filled in. */
export function quotableMistake(
  answers: Answer[],
  since: number,
  wanted: (a: Answer) => boolean,
): Quote | undefined {
  const mistake = openMistakes(answers).find(
    (a) => a.at >= since && a.given && a.given.length <= maxQuote && !isAboutText(a) && wanted(a),
  );
  if (!mistake) return undefined;
  const { question, given, correct } = mistake;
  const fill = (s: string) => (question.includes("___") ? question.replace("___", s) : s);
  return { mistake, given: fill(given), correct: fill(correct) };
}

type Student = {
  answers: Answer[];
  /** The open ones, which the tutor refers to by their number. */
  mistakes: Answer[];
  /** The one the home page brought up. */
  shown?: Quote;
  level: Level;
  /** Why they learn, and how much time they have. */
  goals?: string;
  /** What the tutor planned for this week. */
  plan?: string;
};

/** How the learner has been doing, for the tutor to read. */
export function studentRecord(
  { answers, mistakes, shown, level, goals, plan }: Student,
  now: number,
): string {
  const lines = (title: string, items: string[]) =>
    items.length === 0 ? "" : `${title}:\n${items.map((i) => `- ${i}`).join("\n")}`;
  const share = ({ right, total }: { right: number; total: number }) => `${right}/${total}`;
  const ago = (at: number) => Math.round((dayOf(now) - dayOf(at)) / day);

  const scores = [...firstTryScore(answers, now - scored, now + 1).bySkill].map(
    ([skill, score]: [Skill, { right: number; total: number }]) => `${skill}: ${share(score)}`,
  );
  const describe = (a: Answer) =>
    `Task: ${a.question} | Student: ${a.given || "(did not know)"} | Correct: ${a.correct}`;
  // The tutor's own lessons, by the topic their questions were logged under.
  const taught = new Map<string, { right: number; total: number }>();
  for (const a of answers) {
    if (!a.firstTry || !a.topic.startsWith("tutor:")) continue;
    const title = a.topic.slice("tutor:".length);
    const score = taught.get(title) ?? { right: 0, total: 0 };
    taught.set(title, { right: score.right + Number(a.right), total: score.total + 1 });
  }

  return [
    `Level: ${level.toUpperCase()}`,
    goals ?? "",
    plan ? `Your plan with the student for this week: ${plan}` : "",
    shown ? `Mistake the student was just shown: ${shown.given} | Correct: ${shown.correct}` : "",
    lines("Right on the first try, last 30 days", scores),
    lines(
      "Open mistakes, newest first",
      mistakes.map((a, i) => `${i}. ${a.skill}, ${ago(a.at)} days ago. ${describe(a)}`),
    ),
    lines(
      "Lessons you already gave, with the student's score",
      [...taught].map(([title, score]) => `${title}: ${share(score)}`),
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
}
