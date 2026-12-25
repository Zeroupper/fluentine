import type { Teaching } from "./types";

/** What a learner is expected to know at each level: it drives both what the AI
 * writes and how strictly it marks. */
export const teaching: Teaching = {
  syllabus: {
    a1: `A1 GRAMMAR IN SCOPE: the genders en/et, the definite ending (hunden, huset),
common plurals, the present tense in -r (the same for every person), være and
have, subject and object pronouns, min/mit/mine and din/dit/dine, adjective
agreement (stor/stort/store), ikke right after the verb in main clauses (Jeg
spiser ikke kød, never Jeg ikke spiser kød), verb-second word order (I dag
spiser jeg ...), questions with and without a question word, the modal
verbs kan/skal/vil/må, der er, i and på for places, numbers and the time.
A1 VOCABULARY IN SCOPE: any word that is genuinely A1 level — the everyday
high-frequency vocabulary a beginner meets first. Do not work from a topic
list and do not restrict yourself to a handful of subjects; the only test is
whether an A1 learner would know the word.
NOT IN SCOPE AT A1: past tenses, the perfect, sin/sit/sine, comparatives,
subordinate word order, relative clauses, the passive.`,
    a2: `A2 GRAMMAR IN SCOPE: everything from A1, plus the past tense (regular -ede and
-te, common irregular verbs), the perfect with har/er, the definite form after
an adjective (den store hund, det store hus), comparatives and superlatives,
sin/sit/sine versus hans/hendes, reflexive verbs, the future with skal/vil or
the present, connectors (og, men, så, for, fordi, når, da, hvis), ikke before
the verb in subordinate clauses, prepositions of time (i, om, for ... siden),
ligge/stå/sidde, denne/dette and den her/det her, hjem/hjemme.
A2 VOCABULARY IN SCOPE: any word that is genuinely A2 level or below. Do not
work from a topic list; the only test is whether an A2 learner would know the
word.
NOT IN SCOPE AT A2: the s-passive, the past perfect, unreal conditionals,
reported speech.`,
    b1: `B1 GRAMMAR IN SCOPE: everything from A2, plus relative clauses with som, der
and hvor, the passive with -s and with blive, conditionals (hvis with inversion
in the main clause, ville/kunne for the unreal), the past perfect, reported
speech and indirect questions, at with and without the infinitive, cleft
sentences (det er ... der/som), the small words jo, da, nok, vel and vist,
synes/tror/mener, phrasal verbs, a wider set of connectors (selvom, derfor,
alligevel, desuden).
B1 VOCABULARY IN SCOPE: any word that is genuinely B1 level or below,
including common phrasal verbs and collocations. Do not work from a topic
list; the only test is whether a B1 learner would know the word.`,
  },
  rubric: {
    a1: `A1 expectations: the present tense, være and have, the verb in second place, en/et, the definite ending, common everyday vocabulary. Focus feedback on these basics. Be lenient and encouraging: short, simple, correct sentences should score high (80-100). Do not expect connectors or subordinate clauses.`,
    a2: `A2 expectations: the past tense and the perfect, basic connectors (og, men, fordi, så), adjective endings, den/det before an adjective, sin/sit/sine, prepositions of time and place. Check tense consistency, word order after an opening adverb, and gender. Expect 2-4 connected sentences.`,
    b1: `B1 expectations: a range of tenses, relative clauses, conditionals, the passive, ikke before the verb in subordinate clauses, richer connectors and vocabulary, expressing opinions with reasons. Check word order, prepositions, word choice and collocation, and coherence. Expect a short connected paragraph; mark more strictly.`,
  },
};
