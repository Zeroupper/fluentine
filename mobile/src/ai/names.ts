import { currentCourse } from "../courses";

/** The languages of the course, the way the prompts write them. */
export function names() {
  const { target, known } = currentCourse();
  if (!target.teaching) throw new Error(`${target.name} cannot be learnt: it has no teaching`);
  return {
    target: target.name.toUpperCase(),
    known: known.name.toUpperCase(),
    teaching: target.teaching,
  };
}
