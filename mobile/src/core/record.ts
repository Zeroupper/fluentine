import { taskId, type Answer, type Skill } from "./answers";
import { dayOf } from "./days";
import type { Level } from "./level";
import { firstTryScore } from "./weak-spots";

const maxQuote = 60;
const day = 24 * 60 * 60_000;
const scored = 30 * day;

/** What still goes wrong, newest first, each task once. `answers` are oldest
 * first. */
export function openMistakes(answers: Answer[]): Answer[] {
  const settled = new Set<string>();
  return [...answers].reverse().filter((a) => {
    const id = taskId(a);
    if (settled.has(id) || (a.right && !a.firstTry)) return false;
    settled.add(id);
    return !a.right && !a.fixedAt;
  });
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
    (a) =>
      a.at >= since &&
      a.given &&
      a.given.length <= maxQuote &&
      // Without the text they ask about, these say nothing.
      !/reading|listening/.test(`${a.skill} ${a.topic}`) &&
      wanted(a),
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
};

/** How the learner has been doing, for the tutor to read. */
export function studentRecord({ answers, mistakes, shown, level }: Student, now: number): string {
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
