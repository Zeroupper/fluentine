import { useState } from "react";
import type { Question } from "../ai/reading";
import { playVerdict } from "../device/sounds";
import { logAnswer } from "../state/app";
import { finishExercise } from "../state/exercise";
import { ChoiceQuestion } from "./choice-question";
import { TaskEnd } from "./task-end";

type Props = {
  skill: "reading" | "listening";
  questions: Question[];
  /** The answers are known, so nothing counts as a first try. */
  isReplay: boolean;
  onAgain: () => void;
};

/** The questions about a text. Counts as an exercise once all are answered. */
export function QuestionSet({ skill, questions, isReplay, onAgain }: Props) {
  const [chosen, setChosen] = useState<Record<number, number>>({});

  function choose(i: number, option: number) {
    const { question, options, correct_index } = questions[i];
    const right = option === correct_index;
    const next = { ...chosen, [i]: option };
    setChosen(next);
    logAnswer({
      skill,
      topic: skill,
      question,
      given: options[option],
      correct: options[correct_index],
      right,
      firstTry: !isReplay,
    });
    playVerdict(right);
    if (Object.keys(next).length === questions.length) finishExercise(skill);
  }

  return (
    <>
      {questions.map((q, i) => (
        <ChoiceQuestion
          key={i}
          question={q.question}
          options={q.options}
          correctIndex={q.correct_index}
          chosen={chosen[i]}
          onChoose={(option) => choose(i, option)}
        />
      ))}
      {Object.keys(chosen).length === questions.length && <TaskEnd onAgain={onAgain} />}
    </>
  );
}
