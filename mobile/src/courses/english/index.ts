import type { CourseContent } from "../types";
import articlesLesson from "./grammar/01_articles.json";
import toBeLesson from "./grammar/02_to_be.json";
import pronounsLesson from "./grammar/03_pronouns.json";
import thereIsAreLesson from "./grammar/04_there_is_are.json";
import wordOrderLesson from "./grammar/05_word_order.json";
import presentSimpleContinuousLesson from "./grammar/06_present_simple_continuous.json";
import questionsLesson from "./grammar/07_questions.json";
import demonstrativesLesson from "./grammar/15_demonstratives.json";
import possessivesLesson from "./grammar/16_possessives.json";
import haveGotLesson from "./grammar/17_have_got.json";
import canAbilityLesson from "./grammar/18_can_ability.json";
import imperativesLesson from "./grammar/19_imperatives.json";
import objectPronounsLesson from "./grammar/20_object_pronouns.json";
import adjectivesLesson from "./grammar/21_adjectives.json";
import prepositionsLesson from "./grammar/08_prepositions.json";
import pastSimpleLesson from "./grammar/09_past_simple.json";
import presentPerfectLesson from "./grammar/10_present_perfect.json";
import countableUncountableLesson from "./grammar/11_countable_uncountable.json";
import comparativesLesson from "./grammar/12_comparatives.json";
import pastContinuousLesson from "./grammar/22_past_continuous.json";
import haveToShouldLesson from "./grammar/23_have_to_should.json";
import adverbsLesson from "./grammar/24_adverbs.json";
import gerundInfinitiveIntroLesson from "./grammar/25_gerund_infinitive_intro.json";
import futureLesson from "./grammar/13_future.json";
import modalsConditionalLesson from "./grammar/14_modals_conditional.json";
import presentPerfectContinuousLesson from "./grammar/26_present_perfect_continuous.json";
import pastPerfectLesson from "./grammar/27_past_perfect.json";
import usedToLesson from "./grammar/28_used_to.json";
import passiveLesson from "./grammar/29_passive.json";
import relativeClausesLesson from "./grammar/30_relative_clauses.json";
import reportedSpeechLesson from "./grammar/31_reported_speech.json";
import conditionals2Lesson from "./grammar/32_conditionals_2.json";
import modalsDeductionLesson from "./grammar/33_modals_deduction.json";
import gerundInfinitiveLesson from "./grammar/34_gerund_infinitive.json";
import questionTagsLesson from "./grammar/35_question_tags.json";
import speakingSentences from "./speaking_sentences.json";
import vocabulary from "./vocabulary.json";

export default {
  vocabulary,
  speakingSentences,
  /** In the order they are taught. */
  grammar: [
    articlesLesson,
    toBeLesson,
    pronounsLesson,
    thereIsAreLesson,
    wordOrderLesson,
    presentSimpleContinuousLesson,
    questionsLesson,
    demonstrativesLesson,
    possessivesLesson,
    haveGotLesson,
    canAbilityLesson,
    imperativesLesson,
    objectPronounsLesson,
    adjectivesLesson,
    prepositionsLesson,
    pastSimpleLesson,
    presentPerfectLesson,
    countableUncountableLesson,
    comparativesLesson,
    pastContinuousLesson,
    haveToShouldLesson,
    adverbsLesson,
    gerundInfinitiveIntroLesson,
    futureLesson,
    modalsConditionalLesson,
    presentPerfectContinuousLesson,
    pastPerfectLesson,
    usedToLesson,
    passiveLesson,
    relativeClausesLesson,
    reportedSpeechLesson,
    conditionals2Lesson,
    modalsDeductionLesson,
    gerundInfinitiveLesson,
    questionTagsLesson,
  ],
} as CourseContent;
