import { usePathname } from "expo-router";
import { fetchUpdateAsync, reloadAsync, useUpdates } from "expo-updates";
import { useEffect } from "react";
import { AppState } from "react-native";

const ignore = () => {};

/** Gets a new version whenever the app is opened again, and restarts into it on
 * the home screen, where nothing is lost. Offline the app stays as it is. */
export function useLiveUpdates() {
  const { isUpdatePending } = useUpdates();
  const home = usePathname() === "/";

  useEffect(() => {
    if (isUpdatePending && home) reloadAsync().catch(ignore);
  }, [isUpdatePending, home]);

  // A cold start already looks for one by itself.
  useEffect(() => {
    const opened = AppState.addEventListener("change", (state) => {
      if (state === "active") fetchUpdateAsync().catch(ignore);
    });
    return () => opened.remove();
  }, []);
}
