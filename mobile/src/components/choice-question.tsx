import { Pressable, View } from "react-native";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

type Props = {
  question: string;
  options: string[];
  correctIndex: number;
  /** Undefined until answered. */
  chosen: number | undefined;
  onChoose: (option: number) => void;
};

/** A question with large options. Once answered, the right one gets a tick and
 * a wrong choice a cross, not just a colour. */
export function ChoiceQuestion({ question, options, correctIndex, chosen, onChoose }: Props) {
  const theme = useTheme();
  const answered = chosen !== undefined;
  return (
    <View style={{ gap: 10 }}>
      <Text variant="heading" style={{ marginBottom: 6 }}>
        {question}
      </Text>
      {options.map((option, i) => {
        const verdict =
          answered && i === correctIndex ? "correct" : answered && i === chosen ? "wrong" : null;
        const tint = verdict && theme.verdicts[verdict];
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            disabled={answered}
            onPress={() => onChoose(i)}
            android_ripple={{ color: `${theme.primary}33`, foreground: true }}
            style={{
              minHeight: 56,
              flexDirection: "row",
              alignItems: "center",
              padding: 16,
              borderRadius: 16,
              borderWidth: 2,
              overflow: "hidden",
              borderColor: tint?.text ?? theme.outline,
              backgroundColor: tint?.background,
            }}
          >
            <Text variant="label" color={tint?.text} style={{ flex: 1 }}>
              {option}
            </Text>
            {verdict && (
              <Icon name={verdict === "correct" ? "check" : "close"} color={tint?.text} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
