import { bare } from "../core/check-answer";
import type { Level } from "../core/level";
import { sentenceTiles } from "../core/task";
import { currentCourse, type Word } from "../courses";
import { tr } from "../languages/tr";
import { AiError, chat, list, object, oneOf, text } from "./chat";
import { names } from "./names";

/** A ready-made situation. The other source of scenes is the missed words.
 * `title` and `goal` are translated where they are shown. */
export type Scene = {
  title: string;
  icon: "restaurant" | "medical-services" | "work" | "hotel" | "shopping-cart" | "waving-hand";
  aiRole: string;
  goal: string;
};

export const scenes: Scene[] = [
  {
    title: "Restaurant",
    icon: "restaurant",
    aiRole: "a waiter serving the student in a restaurant",
    goal: "Order a meal and a drink, then ask for the bill.",
  },
  {
    title: "At the doctor",
    icon: "medical-services",
    aiRole: "a family doctor seeing the student as a patient",
    goal: "Describe what is wrong and find out what you should do.",
  },
  {
    title: "Job interview",
    icon: "work",
    aiRole: "a friendly manager interviewing the student for a job",
    goal: "Introduce yourself, describe your experience and ask a question about the job.",
  },
  {
    title: "Hotel",
    icon: "hotel",
    aiRole: "a receptionist at a hotel where the student has just arrived",
    goal: "Check in and find out about breakfast and the wifi.",
  },
  {
    title: "Clothes shop",
    icon: "shopping-cart",
    aiRole: "a shop assistant in a clothes shop",
    goal: "Find something in your size, ask what it costs and pay.",
  },
  {
    title: "New neighbour",
    icon: "waving-hand",
    aiRole: "a friendly neighbour meeting the student for the first time",
    goal: "Introduce yourself and get to know your neighbour.",
  },
];

/** The partner says `question`, and the learner builds `answer` out of word
 * tiles. */
export type Turn = {
  question: string;
  /** Of the answer, in the known language. */
  meaning: string;
  answer: string[];
  /** Tiles that do not belong. */
  wrong: string[];
  /** The missed word the answer practises. */
  word?: Word;
};

export type RolePlay = { title: string; turns: Turn[] };

type RawTurn = {
  question: string;
  answer: string;
  meaning: string;
  wrong: string[];
  word?: string;
};

/** Written in one go, so playing it needs no further requests. From missed
 * words, a scene is invented around those that go together. */
export async function rolePlay(
  level: Level,
  source: { scene: Scene } | { missed: Word[] },
): Promise<RolePlay> {
  const { target, known } = names();
  const scene = "scene" in source ? source.scene : undefined;
  const missed = "missed" in source ? source.missed : [];
  const situation = scene
    ? `You are ${scene.aiRole}. The student's goal: "${scene.goal}"`
    : `The student keeps forgetting these words:
${missed.map((w) => `${w.target} (${w.known[0]})`).join("\n")}
Invent ONE everyday two-person situation in which several of them come up naturally. Ignore words that do not fit; never force one in.`;
  const wordRule = `
- "word": the forgotten word this answer practises, copied exactly, and used in "answer", in whatever form the grammar needs. A different one in each turn where possible; "" if none fits.`;

  const raw = await chat<{ title: string; turns: RawTurn[] }>({
    name: "role_play",
    system: `You write role-plays for a ${known} speaker learning ${target} at CEFR ${level.toUpperCase()} level. ${situation}
"title" is 2-4 ${target} words. "turns" are 5 exchanges that make one connected conversation. In each:
- "question": your line, in ${target}, one short sentence the student answers.
- "answer": the student's reply, ONE natural, grammatical ${target} sentence of 4 to 6 words. The student rebuilds it from shuffled words, so only one word order may be natural: avoid adverbs of time and other words that could also go elsewhere.
- "meaning": that reply in natural ${known}.
- "wrong": 4 single ${target} words that are NOT part of the answer, as tempting mistakes: another verb form, a look-alike, a wrong preposition. None may fit into the answer and leave it correct.${scene ? "" : wordRule}
Return JSON only.`,
    user: "Write the role-play.",
    schema: object({
      title: text,
      turns: list(
        object({
          ...(!scene && { word: oneOf([...missed.map((w) => w.target), ""]) }),
          question: text,
          answer: text,
          meaning: text,
          wrong: list(text),
        }),
      ),
    }),
    maxTokens: 2048,
  });

  const turns = raw.turns.map((t) => usableTurn(t, missed)).filter((t) => t !== null);
  if (turns.length === 0 || (!scene && turns.every((t) => !t.word))) {
    throw new AiError(tr("Could not make a role-play, try again."));
  }
  return { title: scene ? tr(scene.title) : raw.title || tr("Role-play"), turns };
}

/** Null when there is nothing to build. */
export function usableTurn(raw: RawTurn, missed: Word[]): Turn | null {
  const answer = sentenceTiles(raw.answer);
  if (!raw.question || answer.length < 2) return null;
  const used = new Set(answer.map((t) => t.toLowerCase()));
  return {
    question: raw.question,
    meaning: raw.meaning,
    answer,
    wrong: raw.wrong
      .flatMap(sentenceTiles)
      .filter((t) => !used.has(t.toLowerCase()))
      .slice(0, 4),
    // Only a word the answer really uses may be announced.
    word: missed.find((w) => w.target === raw.word && says(answer.join(" "), w)),
  };
}

/** Whole words in any of their forms: "ordered" says "order", but "good" does
 * not say "go". */
function says(sentence: string, word: Word): boolean {
  const { target } = currentCourse();
  const forms = [bare(word.target, target), ...(word.forms ?? [])].map((form) =>
    form.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&"),
  );
  return new RegExp(
    `(?<!\\p{L})(${forms.join("|")})${target.endings ?? ""}(?!\\p{L})`,
    "iu",
  ).test(sentence);
}
