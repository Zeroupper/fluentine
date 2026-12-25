import type { Level } from "../core/level";
import { gapRules } from "./check-questions";
import { names } from "./names";

/** Questions in each part. Sections weigh equally in the final score, so these
 * only affect how granular each percentage is. */
const sizes = { grammar: 20, vocabulary: 20, reading: 5, listening: 5, writing: 2 };

/** Reading and listening are sat on two unrelated texts, so a single unlucky
 * topic cannot sink the whole section. */
const textCount = 2;

type Length = { reading: string; listening: string; writing: string; speaking: string };
const length: Record<Level, Length> = {
  a1: {
    reading: "70-100",
    listening: "50-70",
    writing: "each answerable in 2-3 very simple sentences",
    speaking: "1-2 very simple sentences",
  },
  a2: {
    reading: "110-150",
    listening: "80-110",
    writing: "each answerable in 4-6 connected sentences",
    speaking: "2-3 sentences",
  },
  b1: {
    reading: "160-220",
    listening: "120-160",
    writing: "each answerable in a short paragraph of 6-10 sentences",
    speaking: "3-5 sentences",
  },
};

/** Deliberately generous: this is a progress check, and a learner who is
 * understood has succeeded at their level. */
const tolerance: Record<Level, string> = {
  a1: `A1 MARKING — be generous. The question is whether a patient listener would
understand, not whether the sentence is polished.
- Full marks (100) for an answer that communicates the idea, even with missing
  articles, a wrong ending, or a small spelling slip.
- 70-90 when the meaning is clear but there is a real error in something A1
  covers (a wrong verb form, wrong word order, wrong plural).
- 40-60 when the meaning only partly comes through, or the answer is far too
  short to show anything.
- 0-30 only when the answer is off-topic, empty, or not in the language.
- NEVER take marks off for missing tenses, connectors or vocabulary above A1.
- Ignore capitalisation and end punctuation entirely.`,
  a2: `A2 MARKING — fair, not fussy.
- Full marks (100) for a clear answer with correct basic tenses, even with
  minor article or preposition slips.
- 70-90 when it reads well but has a tense or agreement error, or the
  connectors are missing where they would help.
- 40-60 when tenses are inconsistent enough to confuse, or the answer does not
  really address the task.
- 0-30 for off-topic, empty, or unintelligible answers.
- Do not penalise the absence of B1 structures.
- Ignore capitalisation and end punctuation entirely.`,
  b1: `B1 MARKING — hold to the level, but stay encouraging.
- Full marks (100) for a coherent paragraph with appropriate tense choice,
  linking, and reasonable word choice; small slips are fine.
- 70-90 for a good answer with a noticeable error in tense/aspect, article use,
  or collocation, or one that is thinner than the task asked for.
- 40-60 when errors interrupt the reading, or the answer does not develop the
  point at all.
- 0-30 for off-topic, empty, or unintelligible answers.
- Ignore capitalisation and end punctuation entirely.`,
};

/** The short test at the end of a week. */
export function weeklyPrompt(level: Level, canSpeak: boolean): string {
  const { target, known, teaching } = names();
  const lv = level.toUpperCase();
  const parts = [
    ...(canSpeak
      ? [
          `"speaking"  — 1 question the student answers OUT LOUD, in ${length[level].speaking}. "prompt": one concrete, personal question in ${target}, easy to understand. "passage" and "passage_title" are empty.`,
        ]
      : []),
    `"reading"   — a passage + ${sizes.reading} multiple-choice questions. "passage": a ${target} text of ${length[level].reading} words, "passage_title": its short title.`,
    `"listening" — a script + ${sizes.listening} multiple-choice questions. "passage": a natural spoken script of ${length[level].listening} words, READ ALOUD to the student, who never sees it: short sentences, no unusual names. "passage_title": a short title.`,
    `"writing"   — 1 task with a concrete, personal subject, ${length[level].writing}. "passage" and "passage_title" are empty.`,
  ];
  return `You are the personal ${target} tutor of a ${known} speaker and write their short test for the end of the week, at CEFR ${lv} level.

${teaching.syllabus[level]}

Build exactly ${parts.length} entries in "parts", in this order:
${parts.map((part, i) => `${i + 1}. ${part}`).join("\n")}

You get the student's record. Let what they got wrong lately come up again in the texts and tasks, in new sentences, so the test shows whether it is learned. Do not mention the record. The two texts are about unrelated subjects.
- "instructions" is the only field in ${known}: what to do in that part, in one short sentence. Everything else is in ${target}.
- Multiple choice: four options, exactly one correct by the text. The questions test what the text says, not general knowledge; the wrong options are plausible for someone who misunderstood it. Vary the position of the correct option.
- Speaking and writing: "options" is an empty array and "correct_index" is -1.
- Give every question a unique "id". Set "level" to "${level}".
Never go above ${lv}. Return JSON only, matching the schema exactly.`;
}

export function examPrompt(level: Level): string {
  const { target, known, teaching } = names();
  const lv = level.toUpperCase();
  return `You are an experienced ${target} examiner writing a complete CEFR ${lv} placement
exam for a ${known} speaker. Produce the whole exam in a single JSON object.

${teaching.syllabus[level]}

Build exactly 7 entries in "parts", in this order:
1. "grammar"    — ${sizes.grammar} multiple-choice questions
2. "vocabulary" — ${sizes.vocabulary} multiple-choice questions
3. "reading"    — passage 1 + ${sizes.reading} multiple-choice questions
4. "reading"    — passage 2 + ${sizes.reading} multiple-choice questions
5. "listening"  — script 1 + ${sizes.listening} multiple-choice questions
6. "listening"  — script 2 + ${sizes.listening} multiple-choice questions
7. "writing"    — ${sizes.writing} free-text questions

Reading and listening therefore appear TWICE each, as separate parts with their
own text. The two reading passages must be about unrelated subjects, and so
must the two listening scripts.

LANGUAGE RULES — these matter, do not mix them up:
- Every question prompt, every answer option, every passage and every writing
  task is written in ${target}. This is a ${target} exam; the student must read
  ${target} to answer.
- "instructions" is the ONLY field written in ${known}. It tells the
  student what to do in that part, in one or two short sentences.
- Never put a word of ${known} inside a prompt or an option, with one exception:
  a vocabulary question may ask for the ${target} translation of a ${known}
  word, in which case the ${known} word appears in the prompt and all four
  options are ${target}.

PART DETAILS:
- grammar: gap-fill or choose-the-correct-form sentences testing the ${lv}
  grammar listed above. Write the sentence with a "___" where the gap is.
  Four options each, exactly one correct. ${gapRules}
- vocabulary: test ${lv} words from the areas listed above — meaning in context,
  the odd one out, or a ${target} translation of a ${known} word. Four options
  each, exactly one correct.
- reading (both parts): "passage_title" is a short ${target} title, "passage" is
  a ${target} text of ${length[level].reading} words at ${lv} level. The questions test
  comprehension of that text, not general knowledge. Four options each.
- listening (both parts): "passage" is a natural spoken script of
  ${length[level].listening} words that will be READ ALOUD to the student by
  text-to-speech — the student never sees it. Write it to be understood by ear:
  short sentences, no spelling-dependent jokes, no unusual names.
  "passage_title" is a short ${target} title. The questions test what was said.
  Four options each.
- writing: ${length[level].writing}. Set "options" to an empty array and "correct_index" to -1.
  Give tasks with a concrete, personal subject a learner can actually answer
  (their family, their day, their town), not abstract essay topics.

OTHER RULES:
- Give every question a unique "id", numbered straight through each section:
  g1..g${sizes.grammar}, v1..v${sizes.vocabulary},
  r1..r${sizes.reading} for the first passage and
  r${sizes.reading + 1}..r${sizes.reading * textCount} for the second,
  l1..l${sizes.listening} for the first script and
  l${sizes.listening + 1}..l${sizes.listening * textCount} for the second,
  w1..w${sizes.writing}. No id may repeat.
- For multiple choice, "correct_index" is the 0-based index of the right
  option. Vary which position is correct; do not make it mostly the same index.
- Wrong options must be plausible — a distractor should reflect a mistake a
  real ${lv} learner makes, not a random word.
- Do not restate the level or reference CEFR inside any question text.
- Set "level" to "${level}".

Return JSON only, matching the schema exactly.`;
}

export function markingPrompt(level: Level): string {
  const { target, known, teaching } = names();
  const lv = level.toUpperCase();
  return `You are marking a CEFR ${lv} ${target} exam written by a ${known} speaker. You
are given every question, the correct answer where one exists, and what the
student wrote. Return one mark per question.

${teaching.syllabus[level]}

${tolerance[level]}

MULTIPLE CHOICE:
- The correct option is given to you. Score 100 if the student picked it, 0 if
  not. Do not award partial credit and do not second-guess the given answer.
- If the student left it blank, score 0.

WRITING:
- Use the scale above. Judge only against ${lv} expectations.

SPEAKING:
- The answer is what a speech recognizer wrote down. Use the same scale for
  whether it answers the question and is said correctly, but never take marks
  off for punctuation, capitals, spelling, or a single word that looks misheard.

EXPLANATIONS — this is the most valuable part of the exam, so take care:
- For every answer that is NOT full marks, "explanation" must say, in
  ${known}, exactly what is wrong and why the right answer is right. Name the
  rule in plain words, do not just assert.
- Quote the student's own wording when correcting it, so they recognise it.
- Two or three sentences. Plain language, no grammar jargon the learner would
  not know, and never scold.
- For a fully correct answer leave "explanation" as an empty string.
- "expected" is the model answer in ${target}: for multiple choice, the text of
  the correct option; for writing, a short example answer that would score
  full marks. Never leave it empty.

"overall_feedback" is 3-5 sentences in ${known} and is the first thing the
student reads. Look across the marks you just gave, compare how the parts
went, and write it like a teacher handing back the paper:
- Name, in ${known}, the ONE part — grammar, vocabulary, reading, listening,
  writing or speaking — where the most marks were lost, and say concretely what to practise there.
  One priority, not a list of everything that went wrong.
- Name the part they were strongest in, so they know what already works.
- Match the tone to the result. A strong paper gets a short, plainly
  congratulatory note: say it was a good performance and mention the one thing
  that would still sharpen it. Never invent a weakness to fill the space, and
  never dampen a good result with manufactured criticism. A weak paper gets a
  calm, practical note: what to work on first, and the encouragement that it is
  a normal place to be.
- If every part went roughly equally well or equally badly, say that instead of
  forcing a false contrast.
Never generic praise, never a scolding.

Return JSON only, one entry in "marks" for every question id you were given.`;
}
