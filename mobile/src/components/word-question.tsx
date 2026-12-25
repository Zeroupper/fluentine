import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Keyboard, type TextInput } from "react-native";
import type { Grade } from "../core/check-answer";
import { spellNumbers } from "../core/numbers";
import { recognize, type Prompt } from "../core/prompt";
import { speak } from "../device/speech";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Row } from "../ui/card";
import { FeedbackCard } from "../ui/feedback";
import { IconButton, SpeakButton } from "../ui/icon";
import { Bottom } from "../ui/screen";
import { Input, Text } from "../ui/text";
import { DictationButton, type Dictation } from "./dictation";
import { Words } from "./words";

/** Whether the last word was spoken, so that the next one starts the same way. */
let micMode = true;

type Props = {
  prompt: Prompt;
  /** Empty when the learner does not know the word. */
  onSubmit: (answer: string) => void;
  /** Whether speaking is no option, as spelling counts too. */
  isTyped?: boolean;
  /** Takes the place of the input once answered. */
  feedback?: ReactNode;
};

/** Asks for one word, typed or spoken. A right word is submitted the moment it
 * is heard; a wrong one waits for the learner. Needs a new key per word. */
export function WordQuestion({ prompt, onSubmit, isTyped = false, feedback }: Props) {
  const [text, setText] = useState("");
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const mic = useRef<Dictation>(null);
  const answered = useRef(false);
  const language = tr(prompt.answerLanguage.name);
  const inTarget = prompt.question === prompt.word.target;
  // Holding it before the answer would give that away.
  const Question = inTarget && feedback ? Words : Text;

  function submit(answer: string) {
    // The keyboard, the button and the microphone may all answer at once.
    if (answered.current) return;
    answered.current = true;
    mic.current?.cancel();
    Keyboard.dismiss();
    onSubmit(answer);
  }

  function hear(heard: string[]) {
    const expected = prompt.accepted.join(", ");
    const guesses = heard.map((g) => spellNumbers(g, prompt.answerLanguage, expected));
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
      <Words variant="large" center>
        {tr("What is this in {0}?", language)}
      </Words>
      <Row gap={4} style={{ justifyContent: "center" }}>
        <Question variant="word" center style={{ flexShrink: 1 }}>
          {prompt.question}
        </Question>
        {/* Only the language being learnt is spoken. */}
        {inTarget && (
          <IconButton name="volume-up" size={32} label={tr("Listen")} onPress={speakPrompt} />
        )}
      </Row>
      {prompt.word.pos && (
        <Words variant="small" center>
          {tr(prompt.word.pos)}
        </Words>
      )}
      {feedback ?? (
        <>
          <Input
            ref={input}
            autoFocus={isTyped}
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
          <Bottom>
            {text.trim() ? (
              <Button label={tr("Check")} onPress={() => submit(text)} />
            ) : (
              <Button label={tr("I don't know")} kind="outlined" onPress={() => submit("")} />
            )}
          </Bottom>
          {!isTyped && (
            <DictationButton
              ref={mic}
              locale={prompt.answerLanguage.locale}
              expected={prompt.accepted}
              isAuto={() => micMode && !input.current?.isFocused()}
              onAutoChange={(auto) => (micMode = auto)}
              onHeard={hear}
              onUnavailable={() => input.current?.focus()}
            />
          )}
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
  const Answer = prompt.answer === prompt.word.target ? Words : Text;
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
        <Answer variant="headline" style={{ flexShrink: 1 }}>
          {prompt.answer}
        </Answer>
        <SpeakButton text={prompt.word.target} />
      </Row>
    </FeedbackCard>
  );
}

