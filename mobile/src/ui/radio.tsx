import { Pressable } from "react-native";
import { Fill, Row } from "./card";
import { Icon } from "./icon";
import { Text } from "./text";
import { useTheme } from "./theme";

type Props = { label: string; about?: string; selected: boolean; onPress: () => void };

/** One of a list of options, of which one is selected. */
export function Radio({ label, about, selected, onPress }: Props) {
  const { primary } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ minHeight: 48, justifyContent: "center", paddingVertical: 6 }}
    >
      <Row>
        <Icon
          name={selected ? "radio-button-checked" : "radio-button-unchecked"}
          color={selected ? primary : undefined}
        />
        <Fill>
          <Text>{label}</Text>
          {about && <Text variant="small">{about}</Text>}
        </Fill>
      </Row>
    </Pressable>
  );
}
