import type { CourseContent } from "../types";
import gendersLesson from "./grammar/01_genders.json";
import definiteLesson from "./grammar/02_definite.json";
import pronounsLesson from "./grammar/03_pronouns.json";
import presentLesson from "./grammar/04_present.json";
import objectPronounsLesson from "./grammar/05_object_pronouns.json";
import negationLesson from "./grammar/06_negation.json";
import wordOrderLesson from "./grammar/07_word_order.json";
import questionsLesson from "./grammar/08_questions.json";
import pluralsLesson from "./grammar/09_plurals.json";
import possessivesLesson from "./grammar/10_possessives.json";
import adjectivesLesson from "./grammar/11_adjectives.json";
import modalsLesson from "./grammar/12_modals.json";
import placesLesson from "./grammar/13_places.json";
import pastLesson from "./grammar/14_past.json";
import irregularPastLesson from "./grammar/15_irregular_past.json";
import perfectLesson from "./grammar/16_perfect.json";
import doubleDefiniteLesson from "./grammar/17_double_definite.json";
import comparisonLesson from "./grammar/18_comparison.json";
import ownPossessiveLesson from "./grammar/19_own_possessive.json";
import reflexiveLesson from "./grammar/20_reflexive.json";
import whenLesson from "./grammar/21_when.json";
import subordinateLesson from "./grammar/22_subordinate.json";
import timeLesson from "./grammar/23_time.json";
import positionLesson from "./grammar/24_position.json";
import likeWantLesson from "./grammar/25_like_want.json";
import relativeLesson from "./grammar/26_relative.json";
import passiveLesson from "./grammar/27_passive.json";
import conditionalLesson from "./grammar/28_conditional.json";
import pastPerfectLesson from "./grammar/29_past_perfect.json";
import infinitiveLesson from "./grammar/30_infinitive.json";
import smallWordsLesson from "./grammar/31_small_words.json";
import connectorsLesson from "./grammar/32_connectors.json";
import phrasalLesson from "./grammar/33_phrasal.json";
import emphasisLesson from "./grammar/34_emphasis.json";
import speakingSentences from "./speaking_sentences.json";
import vocabulary from "./vocabulary.json";

export default {
  vocabulary,
  speakingSentences,
  /** In the order they are taught. */
  grammar: [
    gendersLesson,
    definiteLesson,
    pronounsLesson,
    presentLesson,
    objectPronounsLesson,
    negationLesson,
    wordOrderLesson,
    questionsLesson,
    pluralsLesson,
    possessivesLesson,
    adjectivesLesson,
    modalsLesson,
    placesLesson,
    pastLesson,
    irregularPastLesson,
    perfectLesson,
    doubleDefiniteLesson,
    comparisonLesson,
    ownPossessiveLesson,
    reflexiveLesson,
    whenLesson,
    subordinateLesson,
    timeLesson,
    positionLesson,
    likeWantLesson,
    relativeLesson,
    passiveLesson,
    conditionalLesson,
    pastPerfectLesson,
    infinitiveLesson,
    smallWordsLesson,
    connectorsLesson,
    phrasalLesson,
    emphasisLesson,
  ],
} as CourseContent;
