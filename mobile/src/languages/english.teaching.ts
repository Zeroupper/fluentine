import type { Teaching } from "./types";

/** What a learner is expected to know at each level: it drives both what the AI
 * writes and how strictly it marks. */
export const teaching: Teaching = {
  syllabus: {
    a1: `A1 GRAMMAR IN SCOPE: "to be" (am/is/are), subject pronouns, articles a/an/the,
plural -s, this/that/these/those, present simple (incl. third person -s),
have got, can/can't for ability, there is / there are, basic prepositions
(in/on/at), possessive adjectives, question words (what/where/who/when),
imperatives, basic word order (subject-verb-object).
A1 VOCABULARY IN SCOPE: any word that is genuinely A1 level — the everyday
high-frequency vocabulary a beginner meets first. Do not work from a topic
list and do not restrict yourself to a handful of subjects; the only test is
whether an A1 learner would know the word.
NOT IN SCOPE AT A1: past tenses, present perfect, conditionals, passive,
reported speech, phrasal verbs, relative clauses.`,
    a2: `A2 GRAMMAR IN SCOPE: everything from A1, plus past simple (regular and common
irregular verbs), present continuous vs present simple, going to / will for the
future, comparatives and superlatives, countable/uncountable with
some/any/much/many, adverbs of frequency, must/should/have to, connectors
(and, but, because, so, then), prepositions of time and place, possessive
pronouns.
A2 VOCABULARY IN SCOPE: any word that is genuinely A2 level or below. Do not
work from a topic list; the only test is whether an A2 learner would know the
word.
NOT IN SCOPE AT A2: present perfect continuous, third conditional, passive
beyond the simplest forms, reported speech, complex relative clauses.`,
    b1: `B1 GRAMMAR IN SCOPE: everything from A2, plus present perfect (incl. for/since)
and its contrast with past simple, past continuous, first and second
conditional, modals of possibility and deduction (might, could, must be),
relative clauses (who/which/that), the passive in common tenses, used to,
reported speech (basic), gerunds and infinitives after common verbs, a wider
set of connectors (although, however, in addition).
B1 VOCABULARY IN SCOPE: any word that is genuinely B1 level or below,
including common phrasal verbs and collocations. Do not work from a topic
list; the only test is whether a B1 learner would know the word.`,
  },
  rubric: {
    a1: `A1 expectations: simple present tense, "to be", basic SVO word order, articles (a/an/the), common everyday vocabulary, singular/plural. Focus feedback on these basics. Be lenient and encouraging: short, simple, correct sentences should score high (80-100). Do not expect connectors or complex clauses.`,
    a2: `A2 expectations: past simple and future (will/going to), present continuous, basic connectors (and, but, because, so), prepositions of time/place, comparatives, countable/uncountable. Check tense consistency, subject-verb agreement, and prepositions. Expect 2-4 connected sentences.`,
    b1: `B1 expectations: a range of tenses incl. present perfect, first conditional, modals, relative clauses, richer connectors and vocabulary, expressing opinions with reasons. Check tense/aspect choice, articles, word choice and collocation, and coherence. Expect a short connected paragraph; mark more strictly.`,
  },
};
