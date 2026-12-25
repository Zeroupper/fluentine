import { renderHook } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { fetchUpdateAsync, reloadAsync, useUpdates } from "expo-updates";
import { AppState } from "react-native";
import { useLiveUpdates } from "../src/device/updates";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));
jest.mock("expo-updates", () => ({
  useUpdates: jest.fn(),
  reloadAsync: jest.fn(async () => {}),
  fetchUpdateAsync: jest.fn(async () => {}),
}));

beforeEach(() => jest.clearAllMocks());

test.each([
  ["/", true, 1],
  ["/", false, 0],
  ["/lesson", true, 0],
])("on %s with an update ready: %s, restarts %i times", async (path, isUpdatePending, times) => {
  jest.mocked(usePathname).mockReturnValue(path);
  jest.mocked(useUpdates).mockReturnValue({ isUpdatePending } as ReturnType<typeof useUpdates>);
  await renderHook(useLiveUpdates);
  expect(reloadAsync).toHaveBeenCalledTimes(times);
});

test("looks for an update when the app is opened again", async () => {
  jest.mocked(usePathname).mockReturnValue("/");
  jest.mocked(useUpdates).mockReturnValue({ isUpdatePending: false } as ReturnType<typeof useUpdates>);
  const listen = jest.spyOn(AppState, "addEventListener");
  await renderHook(useLiveUpdates);
  listen.mock.calls.forEach(([, changed]) => changed("active"));
  expect(fetchUpdateAsync).toHaveBeenCalledTimes(1);
});
