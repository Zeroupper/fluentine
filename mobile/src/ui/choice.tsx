import { Pressable, View } from "react-native";
import { levels, type Level } from "../core/level";
import { tr } from "../languages/tr";
import { setLevel, useApp } from "../state/app";
import { Icon } from "./icon";
import { Text } from "./text";
import { useTheme } from "./theme";

type Props<T> = {
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onPress: (value: T) => void;
  disabled?: boolean;
};

/** Options to tap; the selected ones have a tick. */
export function Chips<T extends string | number | null>(props: Props<T>) {
  const { options, selected, onPress, disabled } = props;
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map(({ value, label }) => {
        const on = selected.includes(value);
        const color = on ? theme.onSecondaryContainer : theme.onSurface;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: on, disabled }}
            disabled={disabled}
            onPress={() => onPress(value)}
            style={{
              minHeight: 48,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 16,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: on ? theme.secondaryContainer : theme.outline,
              backgroundColor: on ? theme.secondaryContainer : "transparent",
              opacity: disabled ? 0.5 : 1,
            }}
          >
            {on && <Icon name="check" size={20} color={color} />}
            <Text color={color}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const levelOptions = levels.map((value) => ({ value, label: value.toUpperCase() }));

/** The level the AI exercises are written for. */
export function LevelPicker({ disabled }: { disabled?: boolean }) {
  const level = useApp((s) => s.level);
  return (
    <View style={{ gap: 8 }}>
      <Text variant="title">{tr("Level")}</Text>
      <Chips<Level>
        options={levelOptions}
        selected={[level]}
        onPress={setLevel}
        disabled={disabled}
      />
    </View>
  );
}
