import { Directory } from "expo-file-system";
import { courses } from "../src/courses";
import { deleteAll } from "../src/data/database";
import { saveProgress } from "../src/device/progress-file";

jest.mock("expo-file-system", () => ({ Directory: { pickDirectoryAsync: jest.fn() } }));
jest.mock("expo-sharing", () => ({}));
afterEach(deleteAll);

const pick = jest.mocked(Directory.pickDirectoryAsync);

test("progress is saved in the picked folder, under the name of its course", async () => {
  const write = jest.fn(async (_: Uint8Array) => {});
  const createFile = jest.fn((_: string) => ({ write }));
  pick.mockResolvedValueOnce({ createFile } as unknown as Directory);
  expect(await saveProgress(courses[1])).toBe(true);
  expect(createFile.mock.lastCall![0]).toMatch(/^openpanda-danish-.*\.db$/);
  expect(write.mock.lastCall![0].length).toBeGreaterThan(0);
});

test("picking no folder is not a failure, but any other error is", async () => {
  pick.mockRejectedValueOnce({ code: "ERR_FILE_PICKING_CANCELLED" });
  expect(await saveProgress(courses[1])).toBe(false);
  pick.mockRejectedValueOnce(new Error("no picker"));
  await expect(saveProgress(courses[1])).rejects.toThrow("no picker");
});
