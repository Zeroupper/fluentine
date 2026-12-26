import { Directory, File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { Platform } from "react-native";
import { courses, currentCourse, type Course } from "../courses";
import { backup } from "../data/database";

const mimeType = "application/octet-stream";

/** Android does not let an app into Downloads itself, but it does into this. */
const documents =
  Platform.OS === "android"
    ? "content://com.android.externalstorage.documents/document/primary%3ADocuments"
    : undefined;

/** Of the folder picker on Android and on iOS. */
const cancelled = ["ERR_PICKER_CANCELLED", "ERR_FILE_PICKING_CANCELLED"];

const fileName = (course: Course) =>
  `openpanda-${course.id}-${new Date().toISOString().slice(0, 10)}.db`;

/** Saves the progress in a course in a folder the learner picks. False if they
 * pick none. */
export async function saveProgress(course: Course) {
  const folder = await Directory.pickDirectoryAsync(documents).catch((e) => {
    if (cancelled.includes(e.code)) return undefined;
    throw e;
  });
  if (!folder) return false;
  await folder.createFile(fileName(course), mimeType).write(backup(course));
  return true;
}

/** Hands the progress in a course over as a file, to send or upload. */
export async function shareProgress(course: Course) {
  const file = new File(Paths.cache, fileName(course));
  file.create({ overwrite: true });
  await file.write(backup(course));
  await shareAsync(file.uri, { mimeType });
}

/** The file the learner picks, if any, and the course it is of. Only its name
 * tells: a renamed one is taken to be of the current course. */
export async function pickProgress() {
  const { canceled, result } = await File.pickFileAsync({ initialUri: documents });
  if (canceled) return undefined;
  const course = courses.find((c) => result.name.includes(c.id)) ?? currentCourse();
  return { course, bytes: await result.bytes() };
}
