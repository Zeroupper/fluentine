import '../course.dart';

/// What a learner is expected to know at each level. Drives both the questions
/// that get written and the strictness of the marking, so the two cannot drift
/// apart.
String levelSyllabus(String level) =>
    Course.current.target == Language.danish
        ? _danishSyllabus(level)
        : _englishSyllabus(level);

/// What to look at when marking a written answer.
String writingRubric(String level) => Course.current.target == Language.danish
    ? _danishRubric(level)
    : _englishRubric(level);

String _englishSyllabus(String level) => switch (level.toLowerCase()) {
  'a1' =>
    '''
A1 GRAMMAR IN SCOPE: "to be" (am/is/are), subject pronouns, articles a/an/the,
plural -s, this/that/these/those, present simple (incl. third person -s),
have got, can/can't for ability, there is / there are, basic prepositions
(in/on/at), possessive adjectives, question words (what/where/who/when),
imperatives, basic word order (subject-verb-object).
A1 VOCABULARY IN SCOPE: any word that is genuinely A1 level — the everyday
high-frequency vocabulary a beginner meets first. Do not work from a topic
list and do not restrict yourself to a handful of subjects; the only test is
whether an A1 learner would know the word.
NOT IN SCOPE AT A1: past tenses, present perfect, conditionals, passive,
reported speech, phrasal verbs, relative clauses.''',
  'a2' =>
    '''
A2 GRAMMAR IN SCOPE: everything from A1, plus past simple (regular and common
irregular verbs), present continuous vs present simple, going to / will for the
future, comparatives and superlatives, countable/uncountable with
some/any/much/many, adverbs of frequency, must/should/have to, connectors
(and, but, because, so, then), prepositions of time and place, possessive
pronouns.
A2 VOCABULARY IN SCOPE: any word that is genuinely A2 level or below. Do not
work from a topic list; the only test is whether an A2 learner would know the
word.
NOT IN SCOPE AT A2: present perfect continuous, third conditional, passive
beyond the simplest forms, reported speech, complex relative clauses.''',
  _ =>
    '''
B1 GRAMMAR IN SCOPE: everything from A2, plus present perfect (incl. for/since)
and its contrast with past simple, past continuous, first and second
conditional, modals of possibility and deduction (might, could, must be),
relative clauses (who/which/that), the passive in common tenses, used to,
reported speech (basic), gerunds and infinitives after common verbs, a wider
set of connectors (although, however, in addition).
B1 VOCABULARY IN SCOPE: any word that is genuinely B1 level or below,
including common phrasal verbs and collocations. Do not work from a topic
list; the only test is whether a B1 learner would know the word.''',
};

String _danishSyllabus(String level) => switch (level.toLowerCase()) {
  'a1' =>
    '''
A1 GRAMMAR IN SCOPE: the genders en/et, the definite ending (hunden, huset),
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
subordinate word order, relative clauses, the passive.''',
  'a2' =>
    '''
A2 GRAMMAR IN SCOPE: everything from A1, plus the past tense (regular -ede and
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
reported speech.''',
  _ =>
    '''
B1 GRAMMAR IN SCOPE: everything from A2, plus relative clauses with som, der
and hvor, the passive with -s and with blive, conditionals (hvis with inversion
in the main clause, ville/kunne for the unreal), the past perfect, reported
speech and indirect questions, at with and without the infinitive, cleft
sentences (det er ... der/som), the small words jo, da, nok, vel and vist,
synes/tror/mener, phrasal verbs, a wider set of connectors (selvom, derfor,
alligevel, desuden).
B1 VOCABULARY IN SCOPE: any word that is genuinely B1 level or below,
including common phrasal verbs and collocations. Do not work from a topic
list; the only test is whether a B1 learner would know the word.''',
};

String _englishRubric(String level) => switch (level.toLowerCase()) {
      'a1' =>
        'A1 expectations: simple present tense, "to be", basic SVO word '
            'order, articles (a/an/the), common everyday vocabulary, singular/'
            'plural. Focus feedback on these basics. Be lenient and '
            'encouraging: short, simple, correct sentences should score high '
            '(80-100). Do not expect connectors or complex clauses.',
      'a2' =>
        'A2 expectations: past simple and future (will/going to), present '
            'continuous, basic connectors (and, but, because, so), prepositions '
            'of time/place, comparatives, countable/uncountable. Check tense '
            'consistency, subject-verb agreement, and prepositions. Expect 2-4 '
            'connected sentences.',
      _ =>
        'B1 expectations: a range of tenses incl. present perfect, first '
            'conditional, modals, relative clauses, richer connectors and '
            'vocabulary, expressing opinions with reasons. Check tense/aspect '
            'choice, articles, word choice and collocation, and coherence. '
            'Expect a short connected paragraph; mark more strictly.',
    };

String _danishRubric(String level) => switch (level.toLowerCase()) {
      'a1' =>
        'A1 expectations: the present tense, være and have, the verb in second '
            'place, en/et, the definite ending, common everyday vocabulary. '
            'Focus feedback on these basics. Be lenient and encouraging: '
            'short, simple, correct sentences should score high (80-100). Do '
            'not expect connectors or subordinate clauses.',
      'a2' =>
        'A2 expectations: the past tense and the perfect, basic connectors '
            '(og, men, fordi, så), adjective endings, den/det before an '
            'adjective, sin/sit/sine, prepositions of time and place. Check '
            'tense consistency, word order after an opening adverb, and '
            'gender. Expect 2-4 connected sentences.',
      _ =>
        'B1 expectations: a range of tenses, relative clauses, conditionals, '
            'the passive, ikke before the verb in subordinate clauses, richer '
            'connectors and vocabulary, expressing opinions with reasons. '
            'Check word order, prepositions, word choice and collocation, and '
            'coherence. Expect a short connected paragraph; mark more '
            'strictly.',
    };
