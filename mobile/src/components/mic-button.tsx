import { Pressable } from "react-native";
import { tr } from "../languages/tr";
import { Icon } from "../ui/icon";
import { raised, useTheme } from "../ui/theme";

type Props = { listening: boolean; disabled?: boolean; onPress: () => void };

export function MicButton({ listening, disabled, onPress }: Props) {
  const { hues } = useTheme();
  const color = listening ? hues.coral : hues.green;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={listening ? tr("Stop") : tr("Speak")}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignSelf: "center",
          padding: 22,
          borderRadius: 46,
          backgroundColor: color,
          opacity: disabled ? 0.4 : 1,
        },
        raised({ color }, pressed),
      ]}
    >
      <Icon name={listening ? "stop" : "mic"} size={48} color="#ffffff" />
    </Pressable>
  );
}
