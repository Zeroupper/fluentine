import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { checkForUpdateAsync, fetchUpdateAsync, reloadAsync, useUpdates } from "expo-updates";
import { act } from "react";
import { AppState } from "react-native";
import { UpdateSheet } from "../src/components/update-sheet";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));
jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("expo-updates", () => ({
  useUpdates: jest.fn(),
  reloadAsync: jest.fn(async () => {}),
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(async () => {}),
}));

beforeEach(() => jest.clearAllMocks());

const show = async (path: string, state: Partial<ReturnType<typeof useUpdates>>) => {
  jest.mocked(usePathname).mockReturnValue(path);
  jest.mocked(useUpdates).mockReturnValue(state as ReturnType<typeof useUpdates>);
  await render(<UpdateSheet />);
};

test.each([
  ["/", { isDownloading: true, downloadProgress: 0.5 }, true, 0],
  ["/", { isUpdatePending: true }, true, 1],
  ["/", {}, false, 0],
  ["/lesson", { isUpdatePending: true }, false, 0],
])("on %s with %j: shown %s, restarts %i times", async (path, state, shown, times) => {
  await show(path, state);
  expect(screen.queryByText("Updating Fluentine…") !== null).toBe(shown);
  expect(reloadAsync).toHaveBeenCalledTimes(times);
});

test.each([
  [true, 1],
  [false, 0],
])("opened again with a new version: %s, downloads %i times", async (isAvailable, times) => {
  jest.mocked(checkForUpdateAsync).mockResolvedValue({ isAvailable } as never);
  const listen = jest.spyOn(AppState, "addEventListener");
  listen.mockClear();
  await show("/", {});
  await act(async () => listen.mock.calls.forEach(([, changed]) => changed("active")));
  expect(fetchUpdateAsync).toHaveBeenCalledTimes(times);
});
