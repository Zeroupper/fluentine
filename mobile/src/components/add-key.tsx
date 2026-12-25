import { router } from "expo-router";
import { tr } from "../languages/tr";
import { Group, ListRow } from "../ui/list";

/** In place of what needs the AI, while there is no key. */
export const AddKey = ({ about }: { about: string }) => (
  <Group title={tr("AI tutor")}>
    <ListRow
      icon="vpn-key"
      hue="purple"
      title={tr("Add your OpenRouter key")}
      about={about}
      onPress={() => router.push("/api-key")}
    />
  </Group>
);
