import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Keyboard, type TextInput } from "react-native";
import type { Grade } from "../core/check-answer";
import { recognize, type Prompt } from "../core/prompt";
import { speak } from "../device/speech";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Row } from "../ui/card";
import { FeedbackCard } from "../ui/feedback";
import { IconButton, SpeakButton } from "../ui/icon";
import { HeldBy, Input, Text } from "../ui/text";
import { DictationButton, type Dictation } from "./dictation";

/** Whether the last word was spoken, so that the next one starts the same way. */
let micMode = true;

type Props = {
  prompt: Prompt;
  /** Empty when the learner does not know the word. */
  onSubmit: (answer: string) => void;
  /** Takes the place of the input once answered. */
  feedback?: ReactNode;
};

/** Asks for one word, typed or spoken. A right word is submitted the moment it
 * is heard; a wrong one waits for the learner. Needs a new key per word. */
export function WordQuestion({ prompt, onSubmit, feedback }: Props) {
  const [text, setText] = useState("");
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const mic = useRef<Dictation>(null);
  const answered = useRef(false);
  const language = tr(prompt.answerLanguage.name);
  const inTarget = prompt.question === prompt.word.target;

  function submit(answer: string) {
    // The keyboard, the button and the microphone may all answer at once.
    if (answered.current) return;
    answered.current = true;
    mic.current?.cancel();
    Keyboard.dismiss();
    onSubmit(answer);
  }

  function hear(guesses: string[]) {
    // The engine's second guess may be the word that was really said.
    const answer = guesses.map((g) => recognize(g, prompt)).find((a) => a !== undefined);
    setText(answer ?? guesses[0]);
    if (answer !== undefined) submit(answer);
  }

  /** With the microphone off, so that it does not hear the app. */
  function speakPrompt() {
    mic.current?.cancel();
    speak(prompt.question, {
      onDone: () => {
        if (micMode && !text && !input.current?.isFocused()) mic.current?.start();
      },
    });
  }

  return (
    <>
      <Text variant="large" center>
        {tr("What is this in {0}?", language)}
      </Text>
      <Row gap={4} style={{ justifyContent: "center" }}>
        <HeldBy value={feedback ? "text" : "nobody"}>
          <Text variant="word" center known={!inTarget} style={{ flexShrink: 1 }}>
            {prompt.question}
          </Text>
        </HeldBy>
        {/* Only the language being learnt is spoken. */}
        {inTarget && (
          <IconButton name="volume-up" size={32} label={tr("Listen")} onPress={speakPrompt} />
        )}
      </Row>
      {prompt.word.pos && (
        <Text variant="small" center>
          {tr(prompt.word.pos)}
        </Text>
      )}
      {feedback ?? (
        <>
          <Input
            ref={input}
            value={text}
            onChangeText={setText}
            onFocus={() => mic.current?.cancel()}
            onSubmitEditing={() => text.trim() && submit(text)}
            submitBehavior="submit"
            placeholder={tr("Type in {0}", language)}
            autoCorrect={false}
            autoCapitalize="none"
            autoComplete="off"
            size={24}
            style={{ textAlign: "center", marginTop: 12 }}
          />
          {text.trim() ? (
            <Button label={tr("Check")} onPress={() => submit(text)} />
          ) : (
            <Button label={tr("I don't know")} kind="outlined" onPress={() => submit("")} />
          )}
          <DictationButton
            ref={mic}
            locale={prompt.answerLanguage.locale}
            isAuto={() => micMode && !input.current?.isFocused()}
            onAutoChange={(auto) => (micMode = auto)}
            onHeard={hear}
            onUnavailable={() => input.current?.focus()}
          />
        </>
      )}
    </>
  );
}

type FeedbackProps = { prompt: Prompt; given: string; grade: Grade; onNext: () => void };

/** The verdict on a word: green for right, amber for a slip in spelling, red
 * for wrong. */
export function WordFeedback({ prompt, given, grade, onNext }: FeedbackProps) {
  const wrong = grade === "wrong";
  const title = {
    correct: tr("Correct!"),
    almost: tr("Almost! Look closely"),
    wrong: given.trim() ? tr("Incorrect") : tr("The answer is"),
  }[grade];
  return (
    <FeedbackCard
      verdict={grade}
      title={title}
      button={wrong ? tr("Got it") : tr("Next")}
      onNext={onNext}
    >
      {wrong && given.trim() !== "" && (
        <Text style={{ textDecorationLine: "line-through" }}>{given}</Text>
      )}
      <Row gap={4}>
        <Text
          variant="headline"
          known={prompt.answer !== prompt.word.target}
          style={{ flexShrink: 1 }}
        >
          {prompt.answer}
        </Text>
        <SpeakButton text={prompt.word.target} />
      </Row>
    </FeedbackCard>
  );
}

