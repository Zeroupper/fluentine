import * as Speech from "expo-speech";
import { courses, setCurrentCourse } from "../src/courses";
import { speak } from "../src/device/speech";

jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(),
  getAvailableVoicesAsync: async () =>
    [
      "da-dk-x-kfm-local",
      "da-dk-x-nmm-local",
      "da-dk-x-nmm-network",
      "en-us-x-sfg-local",
      "en-gb-x-rjs-local",
      "da-DK-language",
    ].map((identifier) => ({ identifier })),
}));

test.each([
  ["english", "en"],
  ["danish", "da"],
])("%s is said in its own voice", (id, language) => {
  setCurrentCourse(courses.find((c) => c.id === id)!);
  speak("hi");
  expect(Speech.speak).toHaveBeenLastCalledWith("hi", expect.objectContaining({ language }));
});

test("each sentence has a voice of its own language, and keeps it", () => {
  setCurrentCourse(courses.find((c) => c.id === "danish")!);
  const voiceOf = (text: string) => {
    speak(text);
    return jest.mocked(Speech.speak).mock.lastCall![1]!.voice;
  };
  const first = voiceOf("Jeg hedder Mia.");
  const second = voiceOf("Hvor bor du?");
  expect([first, second].sort()).toEqual(["da-dk-x-kfm-local", "da-dk-x-nmm-local"]);
  expect(voiceOf("Jeg hedder Mia.")).toBe(first);
  expect(voiceOf("hund")).toBeUndefined();
});
