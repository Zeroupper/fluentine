import * as Haptics from "expo-haptics";
import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import { Button } from "./button";
import { Row } from "./card";
import { Icon } from "./icon";
import { useScrollToEnd } from "./screen";
import { Text } from "./text";
import { useTheme, type Verdict } from "./theme";

const icons = { correct: "check-circle", almost: "info", wrong: "cancel" } as const;

type Props = {
  verdict: Verdict;
  title: string;
  children?: ReactNode;
  button: string;
  onNext: () => void;
};

/** The verdict on an answer, with the one button that moves on. */
export function FeedbackCard({ verdict, title, children, button, onNext }: Props) {
  const { background, text } = useTheme().verdicts[verdict];
  const scrollToEnd = useScrollToEnd();
  useEffect(() => {
    Haptics.impactAsync(
      verdict === "wrong" ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
    );
  }, [verdict]);
  return (
    <View
      onLayout={scrollToEnd}
      style={{
        backgroundColor: background,
        borderColor: text,
        borderWidth: 2,
        borderRadius: 20,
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
      <Button label={button} onPress={onNext} />
    </View>
  );
}

export function ErrorBox({ message }: { message: string }) {
  const { background, text } = useTheme().verdicts.wrong;
  return (
    <Row style={{ backgroundColor: background, borderRadius: 12, padding: 12 }}>
      <Icon name="error-outline" color={text} />
      <Text color={text} style={{ flex: 1 }}>
        {message}
      </Text>
    </Row>
  );
}
