import { Pressable, View } from "react-native";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { raised, useTheme } from "../ui/theme";
import { Words } from "./words";

type Props = {
  question: string;
  options: string[];
  correctIndex: number;
  /** Undefined until answered. */
  chosen: number | undefined;
  onChoose: (option: number) => void;
  /** Holding a word would give the answer away. */
  isSecret?: boolean;
};

/** A question with large options. Once answered, the right one gets a tick and
 * a wrong choice a cross, not just a colour. */
export function ChoiceQuestion(props: Props) {
  const { question, options, correctIndex, chosen, onChoose, isSecret } = props;
  const theme = useTheme();
  const answered = chosen !== undefined;
  const Question = isSecret && !answered ? Text : Words;
  return (
    <View style={{ gap: 10 }}>
      <Question variant="heading" style={{ marginBottom: 6 }}>
        {question}
      </Question>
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
            style={({ pressed }) => [
              {
                minHeight: 60,
                flexDirection: "row",
                alignItems: "center",
                padding: 16,
                borderRadius: 18,
                borderWidth: 2,
                borderColor: tint?.text ?? theme.line,
                backgroundColor: tint?.background ?? theme.card,
              },
              raised({ edge: tint?.text ?? theme.line }, pressed),
            ]}
          >
            {isSecret && !answered ? (
              <Text variant="label" style={{ flex: 1 }}>
                {option}
              </Text>
            ) : (
              <Words
                variant="label"
                color={tint?.text}
                style={{ flex: 1 }}
                onPress={answered ? undefined : () => onChoose(i)}
              >
                {option}
              </Words>
            )}
            {verdict && (
              <Icon name={verdict === "correct" ? "check" : "close"} color={tint?.text} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
