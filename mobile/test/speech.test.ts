import * as Speech from "expo-speech";
import { courses, setCurrentCourse } from "../src/courses";
import { speak } from "../src/device/speech";

jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn() }));

test.each([
  ["english", "en"],
  ["danish", "da"],
])("%s is said in its own voice", (id, language) => {
  setCurrentCourse(courses.find((c) => c.id === id)!);
  speak("hi");
  expect(Speech.speak).toHaveBeenLastCalledWith("hi", expect.objectContaining({ language }));
});
