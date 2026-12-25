import { danish, english, hungarian } from "../languages";
import type { Course } from "./types";

export type * from "./types";

/** To add a course: a folder like `english/`, and an entry here. A new language
 * also needs one in `languages/`. */
export const courses: Course[] = [
  {
    id: "english",
    title: "Angol, magyarul",
    flag: "🇬🇧",
    known: hungarian,
    target: english,
    content: () => require("./english").default,
  },
  {
    id: "danish",
    title: "Danish, from English",
    flag: "🇩🇰",
    known: english,
    target: danish,
    content: () => require("./danish").default,
  },
];

let current = courses[0];

export const currentCourse = () => current;

/** Only the app state calls this: everything on screen belongs to one course. */
export function setCurrentCourse(course: Course) {
  current = course;
}
