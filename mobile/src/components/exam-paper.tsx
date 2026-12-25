import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sections, type Exam, type ExamPart, type ExamQuestion } from "../core/exam";
import { speak, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Card, Divider, Fill, Row } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Icon } from "../ui/icon";
import { Radio } from "../ui/radio";
import { Screen } from "../ui/screen";
import { HeldBy, Input, Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { sectionLabel } from "./exam-result";

type Answers = Record<string, string>;

type Props = {
  exam: Exam;
  answers: Answers;
  onAnswer: (id: string, answer: string) => void;
  error?: string;
  onSubmit: () => void;
};

/** Sitting the exam, one section per page. */
export function ExamPaper({ exam, answers, onAnswer, error, onSubmit }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pages = sections.filter((s) => exam.parts.some((p) => p.section === s));
  // An error means it was just submitted, from the last page.
  const [step, setStep] = useState(error ? pages.length - 1 : 0);
  const parts = exam.parts.filter((p) => p.section === pages[step]);
  const questions = parts.flatMap((p) => p.questions);
  const choices = questions.filter((q) => q.options.length > 0);

  function goTo(next: number) {
    stopSpeaking();
    setStep(next);
  }

  return (
    <Screen
      scrollKey={step}
      top={
        <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 6 }}>
          <Row gap={4}>
            {pages.map((page, i) => (
              <View
                key={page}
                style={{
                  flex: 1,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: i <= step ? theme.primary : theme.field,
                }}
              />
            ))}
          </Row>
          <Text variant="heading">
            {step + 1}/{pages.length} — {sectionLabel(pages[step])}
          </Text>
          {choices.length > 0 && (
            <Text>
              {tr("{0}/{1} answered", choices.filter((q) => answers[q.id]).length, choices.length)}
            </Text>
          )}
        </View>
      }
      bottom={
        <View style={{ padding: 16, paddingBottom: 16 + insets.bottom, gap: 12 }}>
          {error && <ErrorBox message={error} />}
          <Row>
            {step > 0 && (
              <Fill>
                <Button kind="outlined" label={tr("Back")} onPress={() => goTo(step - 1)} />
              </Fill>
            )}
            <Fill>
              {step === pages.length - 1 ? (
                <Button icon="check" label={tr("Submit")} onPress={onSubmit} />
              ) : (
                <Button label={tr("Next")} onPress={() => goTo(step + 1)} />
              )}
            </Fill>
          </Row>
        </View>
      }
    >
      {parts.map((part, i) => (
        <View key={i} style={{ gap: 14 }}>
          {i > 0 && <Divider />}
          <PartIntro part={part} number={parts.length > 1 ? i + 1 : undefined} />
          <HeldBy value="nobody">
            {part.questions.map((q) => (
              <Question
                key={q.id}
                question={q}
                // Numbered across the page, not per text.
                number={questions.indexOf(q) + 1}
                answer={answers[q.id] ?? ""}
                onAnswer={(answer) => onAnswer(q.id, answer)}
              />
            ))}
          </HeldBy>
        </View>
      ))}
    </Screen>
  );
}

function PartIntro({ part, number }: { part: ExamPart; number?: number }) {
  const listening = part.section === "listening";
  return (
    <View style={{ gap: 8 }}>
      {number && (
        <Text variant="title">
          {listening ? tr("Recording {0}", number) : tr("Text {0}", number)}
        </Text>
      )}
      {part.instructions !== "" && <Text>{part.instructions}</Text>}
      {part.passage !== "" &&
        (listening ? (
          // What is said is never shown.
          <Card>
            <Row>
              <Icon name="headphones" />
              <Text style={{ flex: 1 }}>{tr("Listen as many times as you like.")}</Text>
              <Button hue="blue" label={tr("Play")} onPress={() => speak(part.passage)} />
            </Row>
          </Card>
        ) : (
          <Card style={{ gap: 8 }}>
            <HeldBy value="nobody">
              {part.passage_title !== "" && <Text variant="title">{part.passage_title}</Text>}
              <Text variant="large">{part.passage}</Text>
            </HeldBy>
          </Card>
        ))}
    </View>
  );
}

type QuestionProps = {
  question: ExamQuestion;
  number: number;
  answer: string;
  onAnswer: (answer: string) => void;
};

function Question({ question, number, answer, onAnswer }: QuestionProps) {
  const language = tr(useApp((s) => s.course).target.name);
  return (
    <Card>
      <Text variant="label" style={{ marginBottom: 8 }}>
        {number}. {question.prompt}
      </Text>
      {question.options.map((option) => (
        <Radio
          key={option}
          label={option}
          selected={answer === option}
          onPress={() => onAnswer(option)}
        />
      ))}
      {question.options.length === 0 && (
        <Input
          multiline
          value={answer}
          onChangeText={onAnswer}
          placeholder={tr("Write your answer in {0}…", language)}
          size={18}
          style={{ minHeight: 110, textAlignVertical: "top" }}
        />
      )}
    </Card>
  );
}
