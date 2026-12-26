import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { courses, currentCourse, type Course } from "../courses";
import { backup } from "../data/database";

/** Hands the progress in a course over as a file, to save or send. */
export async function shareProgress(course: Course) {
  const day = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `openpanda-${course.id}-${day}.db`);
  file.create({ overwrite: true });
  file.write(backup(course));
  await shareAsync(file.uri, { mimeType: "application/octet-stream" });
}

/** The file the learner picks, if any, and the course it is of. Only its name
 * tells: a renamed one is taken to be of the current course. */
export async function pickProgress() {
  const { canceled, result } = await File.pickFileAsync();
  if (canceled) return undefined;
  const course = courses.find((c) => result.name.includes(c.id)) ?? currentCourse();
  return { course, bytes: await result.bytes() };
}
