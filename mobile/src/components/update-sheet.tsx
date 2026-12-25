import { usePathname } from "expo-router";
import { checkForUpdateAsync, fetchUpdateAsync, reloadAsync, useUpdates } from "expo-updates";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { tr } from "../languages/tr";
import { ProgressBar } from "../ui/progress";
import { Sheet } from "../ui/sheet";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

const ignore = () => {};

async function getUpdate() {
  if ((await checkForUpdateAsync()).isAvailable) await fetchUpdateAsync();
}

/** Gets a new version whenever the app is opened, shows that it is coming, and
 * restarts into it on the home screen, where nothing is lost. Once in the app. */
export function UpdateSheet() {
  const { isDownloading, downloadProgress = 0, isUpdatePending } = useUpdates();
  const { surface, primary } = useTheme();
  const [closed, setClosed] = useState(false);
  const home = usePathname() === "/";
  const restart = isUpdatePending && home;

  useEffect(() => {
    if (!restart) return;
    const reloadScreenOptions = { backgroundColor: surface, spinner: { color: primary } };
    reloadAsync({ reloadScreenOptions }).catch(ignore);
  }, [restart, surface, primary]);

  // A cold start already looks for one by itself. Offline the app stays as it is.
  useEffect(() => {
    const opened = AppState.addEventListener("change", (state) => {
      if (state === "active") getUpdate().catch(ignore);
    });
    return () => opened.remove();
  }, []);

  if (closed || !home || !(isDownloading || isUpdatePending)) return null;
  return (
    <Sheet onClose={() => setClosed(true)}>
      <Text variant="heading">{tr("Updating Fluentine…")}</Text>
      <Text>{tr("The app restarts by itself in a moment.")}</Text>
      <ProgressBar value={isUpdatePending ? 1 : downloadProgress} />
    </Sheet>
  );
}
