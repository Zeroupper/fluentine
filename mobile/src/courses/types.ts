import type { Level } from "../core/level";
import type { Language } from "../languages";

export type Word = {
  /** Progress is stored under it: never change or reuse one. */
  id: number;
  /** With its article or infinitive marker: "en hund", "at spise". */
  target: string;
  /** Other forms it takes in a sentence: "hunden", "spiste". */
  forms?: string[];
  /** What it means; the first is the one asked. */
  known: string[];
  level: Level;
  pos?: string;
};

export type GrammarSection = {
  heading: string;
  body: string;
  examples?: { target: string; known: string }[];
};

export type GrammarExercise = {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

export type GrammarLesson = {
  /** Progress is stored under it, and under the position of each exercise. */
  id: string;
  title: string;
  subtitle: string;
  level: Level;
  sections: GrammarSection[];
  exercises: GrammarExercise[];
};

export type CourseContent = {
  /** Most frequent first: new cards come in this order. */
  vocabulary: Word[];
  speakingSentences: { level: Level; text: string }[];
  grammar: GrammarLesson[];
};

/** What is learnt, and the language it is explained in. The menus are in the
 * target language. */
export type Course = {
  /** Stored as the chosen course, and names its database. Never change one. */
  id: string;
  /** In the known language, to find the way back from menus not understood. */
  title: string;
  flag: string;
  known: Language;
  target: Language;
  /** Loaded only when the course is opened. */
  content: () => CourseContent;
};
