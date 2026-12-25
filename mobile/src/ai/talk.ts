import { levels, type Level } from "../core/level";
import {
  minTalkSeconds,
  realMistakes,
  talkSeconds,
  type Talk,
  type TalkLine,
  type TalkMarks,
  type TalkMistake,
} from "../core/talk";
import { tr } from "../languages/tr";
import { AiError, boolean, chat, integer, list, object, oneOf, text } from "./chat";
import { names, teacher } from "./names";
import type { Scene } from "./role-play";

/** Without a scene it takes one from the life of the learner. */
export async function startTalk(level: Level, learner: string, scene?: Scene): Promise<Talk> {
  const { target, known } = names();
  const about = scene
    ? `You play ${scene.aiRole}. The student's goal: "${scene.goal}"`
    : `Choose one concrete everyday situation with two people that fits what the student learns for, and play the other person. For example a waiter who comes to take the order, a receptionist at a hotel, a new colleague, a neighbour. Pick a different one each time.`;
  return chat<Talk>({
    name: "talk",
    system: `${teacher()} You set up a spoken conversation of at most ${talkSeconds / 60} minutes with a student at CEFR ${level.toUpperCase()} level. ${about}
- "title": 2-4 ${target} words.
- "situation": 1-2 short sentences in ${known}, said to the student: where they are, who is talking to them, and what they want, concretely enough to answer from (where to, for how many, on which day).
- "role": in English, for the one who plays it: who you are, a few concrete facts you may be asked about (such as what is on the menu, with prices), and what has to be settled before the conversation is over.
- "opening": your first line in ${target}, as that person would really say it. One or two short sentences at ${level.toUpperCase()} level, ending in a question.
Return JSON only.`,
    user: `${learner}\nVariation: ${Math.floor(Math.random() * 1000)}`,
    schema: object({ title: text, situation: text, role: text, opening: text }),
    maxTokens: 768,
  });
}

const transcript = (lines: TalkLine[]) =>
  lines.map((l) => `${l.by === "partner" ? "YOU" : "STUDENT"}: ${l.text}`).join("\n");

type Reply = { say: string; isOver: boolean };

/** What the partner says next. */
export async function answerTalk(
  { role }: Talk,
  lines: TalkLine[],
  level: Level,
  secondsLeft: number,
): Promise<Reply> {
  const { target } = names();
  const isEarly = talkSeconds - secondsLeft < minTalkSeconds;
  const isTimeUp = secondsLeft <= 15;
  const lead = isTimeUp
    ? "You have to go now, even though not everything is settled: say so the way this person would, and say goodbye. Ask nothing."
    : `Lead the conversation: react to what they said, then move things on with ONE question. Not only questions they can answer with yes or a single word: a few times ask an open one that fits, about why, how, what happened or what they think, to hear what they can say. ${
        secondsLeft <= 45
          ? "There is little time left: bring it to an end."
          : isEarly
            ? "It has only just begun: unless the student wants to leave, keep it going with something that fits, and do not end it yet."
            : "Once what had to be settled is settled, say goodbye instead of asking."
      }`;
  const reply = await chat<Reply>({
    name: "talk_reply",
    system: `You are in a spoken conversation with someone who is learning ${target}. ${role}
Stay in this role. "say" is your next line in ${target}. ${lead} One or two short sentences, natural spoken language, no lists, no emoji, no stage directions. They are at about CEFR ${level.toUpperCase()} level: speak a little more simply when they struggle, and more richly when they do well.
Never correct them, teach, praise their language or translate. Their words come from a speech recognizer, so a word can be wrong: go by what they most likely meant. If you really cannot tell, ask again the way this person would. If they speak another language or ask for help, stay in the role and say it again in easier ${target}.
"isOver" is true only when "say" is your goodbye. Return JSON only.`,
    // Last, or what is not settled yet gets another question.
    user: transcript(lines) + (isTimeUp ? "\n\n(You have to go. Say goodbye, without a question.)" : ""),
    schema: object({ say: text, isOver: boolean }),
    maxTokens: 256,
    timeoutMs: 15_000,
  });
  if (!reply.say.trim()) throw new AiError(tr("The model gave no answer, try again."));
  return { ...reply, isOver: reply.isOver || isTimeUp };
}

type RawMarks = Omit<TalkMarks, "mistakes"> & { mistakes: Omit<TalkMistake, "question">[] };

/** `learner` is how else they are doing. */
export async function markTalk(
  { situation }: Talk,
  lines: TalkLine[],
  learner: string,
): Promise<TalkMarks> {
  const { target, known, teaching } = names();
  const marks = await chat<RawMarks>({
    name: "talk_marks",
    system: `${teacher()} You mark a conversation the student had out loud. Judge only the STUDENT lines, as an experienced CEFR speaking examiner.
You read what a speech recognizer wrote down. So punctuation, capitals and spelling are never mistakes, a single word that makes no sense was probably misheard, and you cannot hear pronunciation or pauses: say nothing about them. Short answers are normal in a conversation and are no mistake.
What each level means:
${levels.map((l) => `${l.toUpperCase()}: ${teaching.syllabus[l]}`).join("\n")}
- "level": the highest level they showed. Go by the range and correctness of what they said, and whether they understood and moved the conversation on. One-word answers show A1 only, however correct.
- "percent": 0-100, how fully they do what that level asks for. 50 is just reached; above 85 is ready for the next level. If they hardly said anything, below 30.
- "mistakes": at most 5, the most useful first; empty if there are none. Only what is really wrong or would sound odd to a native speaker. "said": their words, copied exactly from one STUDENT line, only the wrong part with the words around it. "better": the same part said right in ${target}. "why": the reason in simple ${known}, one short sentence.
- "summary": 1-2 sentences in ${known}: how the conversation went and whether they got what they came for.
- "good": one concrete thing they did well, in ${known}, quoting their words if you can.
- "focus": the one or two language skills or rules to work on next, in ${known}, concrete, with a ${target} example. Use the record as well, if it shows the same weakness. Say nothing about their time or schedule.
Say "you" to the student, warm and honest. Never invent anything they did not say. Return JSON only.`,
    user: `Situation: ${situation}\n\nConversation (YOU is the partner):\n${transcript(lines)}\n\nThe student's record, only for "focus":\n${learner}`,
    schema: object({
      level: oneOf(levels),
      percent: integer,
      mistakes: list(object({ said: text, better: text, why: text })),
      summary: text,
      good: text,
      focus: text,
    }),
    maxTokens: 1536,
    timeoutMs: 40_000,
  });
  return {
    ...marks,
    percent: Math.min(100, Math.max(0, marks.percent)),
    mistakes: realMistakes(marks.mistakes, lines),
  };
}
