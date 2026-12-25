import { Pressable, View } from "react-native";
import { Text } from "./text";
import { useTheme } from "./theme";

type Props<T> = {
  options: readonly { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
};

/** Switches between views of the same thing. */
export function Tabs<T extends string>({ options, selected, onSelect }: Props<T>) {
  const { field, primary, onPrimary, onSurfaceVariant } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: "row", backgroundColor: field, borderRadius: 16, padding: 4 }}
    >
      {options.map(({ value, label }) => {
        const on = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(value)}
            style={{
              flex: 1,
              minHeight: 44,
              justifyContent: "center",
              paddingHorizontal: 6,
              borderRadius: 12,
              backgroundColor: on ? primary : undefined,
            }}
          >
            <Text variant="small" weight={800} center color={on ? onPrimary : onSurfaceVariant}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
