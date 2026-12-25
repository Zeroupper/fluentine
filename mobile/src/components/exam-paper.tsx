import { useEffect, useState } from "react";
import { View } from "react-native";
import { sections, type Exam, type ExamPart, type ExamQuestion } from "../core/exam";
import { stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Card, Divider, Fill, Row } from "../ui/card";
import { ErrorBox } from "../ui/feedback";
import { Radio } from "../ui/radio";
import { Bottom, Screen } from "../ui/screen";
import { Input, Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { sectionLabel } from "./exam-result";
import { MicButton } from "./mic-button";
import { maxPlays, Recording } from "./recording";
import { useSpeech } from "./use-speech";
import { Words } from "./words";

type Answers = Record<string, string>;

type Props = {
  exam: Exam;
  answers: Answers;
  onAnswer: (id: string, answer: string) => void;
  /** How often each recording was played, by its text. */
  plays: Record<string, number>;
  onPlay: (passage: string) => void;
  error?: string;
  onSubmit: () => void;
};

/** Sitting the exam, one section per page. */
export function ExamPaper({ exam, answers, onAnswer, plays, onPlay, error, onSubmit }: Props) {
  const theme = useTheme();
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
    >
      <Bottom>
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
      </Bottom>
      {parts.map((part, i) => (
        <View key={i} style={{ gap: 14 }}>
          {i > 0 && <Divider />}
          <PartIntro
            part={part}
            number={parts.length > 1 ? i + 1 : undefined}
            plays={plays[part.passage] ?? 0}
            onPlay={() => onPlay(part.passage)}
          />
          {part.questions.map((q) => (
            <Question
              key={q.id}
              question={q}
              // Numbered across the page, not per text.
              number={questions.indexOf(q) + 1}
              isSpoken={part.section === "speaking"}
              answer={answers[q.id] ?? ""}
              onAnswer={(answer) => onAnswer(q.id, answer)}
            />
          ))}
        </View>
      ))}
    </Screen>
  );
}

type IntroProps = { part: ExamPart; number?: number; plays: number; onPlay: () => void };

function PartIntro({ part, number, plays, onPlay }: IntroProps) {
  const listening = part.section === "listening";
  return (
    <View style={{ gap: 8 }}>
      {number && (
        <Text variant="title">
          {listening ? tr("Recording {0}", number) : tr("Text {0}", number)}
        </Text>
      )}
      {part.instructions !== "" && <Words isKnown>{part.instructions}</Words>}
      {part.passage !== "" &&
        (listening ? (
          // What is said is never shown.
          <Card style={{ gap: 12 }}>
            <Words>{tr("You can listen {0} times.", maxPlays)}</Words>
            <Recording text={part.passage} plays={plays} onPlay={onPlay} />
          </Card>
        ) : (
          <Card style={{ gap: 8 }}>
            {part.passage_title !== "" && <Text variant="title">{part.passage_title}</Text>}
            <Text variant="large">{part.passage}</Text>
          </Card>
        ))}
    </View>
  );
}

type QuestionProps = {
  question: ExamQuestion;
  number: number;
  isSpoken: boolean;
  answer: string;
  onAnswer: (answer: string) => void;
};

function Question({ question, number, isSpoken, answer, onAnswer }: QuestionProps) {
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
      {isSpoken && <SpokenAnswer answer={answer} onAnswer={onAnswer} />}
      {question.options.length === 0 && !isSpoken && (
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

/** What was heard is shown, so that it can be said again if it went wrong. */
function SpokenAnswer({ answer, onAnswer }: Pick<QuestionProps, "answer" | "onAnswer">) {
  const { heard, listening, available, toggle } = useSpeech("");
  // Right away: the learner may go on before the microphone is off.
  useEffect(() => {
    if (heard) onAnswer(heard);
    // Only something new that was heard changes the answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard]);
  return (
    <View style={{ gap: 12 }}>
      {answer !== "" && <Text variant="large">{`“${answer}”`}</Text>}
      <MicButton listening={listening} disabled={!available} onPress={toggle} />
      <Text variant="small" center>
        {listening
          ? tr("Speak now… tap when you are done")
          : answer
            ? tr("Tap to say it again")
            : tr("Tap the microphone")}
      </Text>
    </View>
  );
}
