import { currentCourse } from "../courses";

/** `english` in the language of the menus, with `{0}`, `{1}`… replaced. */
export function tr(english: string, ...values: (string | number)[]): string {
  const text = currentCourse().target.menus?.[english] ?? english;
  return text.replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)]));
}
