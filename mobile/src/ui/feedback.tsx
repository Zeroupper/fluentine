import * as Haptics from "expo-haptics";
import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import { playVerdict } from "../device/sounds";
import { Button } from "./button";
import { Row } from "./card";
import { Icon } from "./icon";
import { Bottom, useScrollToEnd } from "./screen";
import { Text } from "./text";
import { useTheme, type Verdict } from "./theme";

const hues = { correct: "green", almost: "orange", wrong: "coral" } as const;
const icons = { correct: "check-circle", almost: "info", wrong: "cancel" } as const;

type Props = {
  verdict: Verdict;
  title: string;
  children?: ReactNode;
  button: string;
  onNext: () => void;
};

/** The verdict on an answer, and below it the one button that moves on, in the
 * place of the one that checked. */
export function FeedbackCard({ verdict, title, children, button, onNext }: Props) {
  const { background, text } = useTheme().verdicts[verdict];
  const scrollToEnd = useScrollToEnd();
  useEffect(() => {
    playVerdict(verdict !== "wrong");
    Haptics.impactAsync(
      verdict === "wrong" ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
    );
  }, [verdict]);
  return (
    <View
      onLayout={scrollToEnd}
      style={{
        marginTop: "auto",
        backgroundColor: background,
        borderRadius: 22,
        padding: 20,
        gap: 12,
      }}
    >
      <Row>
        <Icon name={icons[verdict]} size={32} color={text} />
        <Text variant="heading" color={text} style={{ flex: 1 }}>
          {title}
        </Text>
      </Row>
      {children}
      <Bottom>
        <Button hue={hues[verdict]} label={button} onPress={onNext} />
      </Bottom>
    </View>
  );
}

export function ErrorBox({ message }: { message: string }) {
  const { background, text } = useTheme().verdicts.wrong;
  return (
    <Row style={{ backgroundColor: background, borderRadius: 16, padding: 14 }}>
      <Icon name="error-outline" color={text} />
      <Text color={text} style={{ flex: 1 }}>
        {message}
      </Text>
    </Row>
  );
}
