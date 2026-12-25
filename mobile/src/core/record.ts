import type { Answer, Skill } from "./answers";
import { dayOf } from "./days";
import type { Level } from "./level";
import { firstTryScore } from "./weak-spots";

const maxMistakes = 30;
const day = 24 * 60 * 60_000;
const scored = 30 * day;

/** The newest wrong answer since `since` that can be quoted back and has not
 * been put right. `answers` are oldest first. */
export function openMistake(
  answers: Answer[],
  since: number,
  wanted: (a: Answer) => boolean = () => true,
): { given: string; correct: string; item: string } | undefined {
  const fixed = new Set<string>();
  for (let i = answers.length - 1; i >= 0 && answers[i].at >= since; i--) {
    const a = answers[i];
    const id = `${a.topic} ${a.item} ${a.question}`;
    if (a.right) {
      if (a.firstTry) fixed.add(id);
      continue;
    }
    // Without the text they ask about, these say nothing.
    const aboutText = /reading|listening/.test(`${a.skill} ${a.topic}`);
    if (aboutText || !a.given || a.given.length > 60 || fixed.has(id) || !wanted(a)) continue;
    const fill = (s: string) => (a.question.includes("___") ? a.question.replace("___", s) : s);
    return { given: fill(a.given), correct: fill(a.correct), item: a.item };
  }
}

/** How the learner has been doing, for the tutor to read. */
export function studentRecord(
  answers: Answer[],
  level: Level,
  now: number,
  shown?: { given: string; correct: string },
): string {
  const lines = (title: string, items: string[]) =>
    items.length === 0 ? "" : `${title}:\n${items.map((i) => `- ${i}`).join("\n")}`;
  const share = ({ right, total }: { right: number; total: number }) => `${right}/${total}`;
  const ago = (at: number) => Math.round((dayOf(now) - dayOf(at)) / day);

  const scores = [...firstTryScore(answers, now - scored, now + 1).bySkill].map(
    ([skill, score]: [Skill, { right: number; total: number }]) => `${skill}: ${share(score)}`,
  );
  const mistakes = answers
    .filter((a) => !a.right)
    .slice(-maxMistakes)
    .reverse()
    .map(
      (a) =>
        `${a.skill}, ${ago(a.at)} days ago. Task: ${a.question} | Student: ${a.given || "(did not know)"} | Correct: ${a.correct}`,
    );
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
    lines("Mistakes, newest first", mistakes),
    lines(
      "Lessons you already gave, with the student's score",
      [...taught].map(([title, score]) => `${title}: ${share(score)}`),
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
}
