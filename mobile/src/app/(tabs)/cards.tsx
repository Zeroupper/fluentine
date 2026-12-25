import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import {
  cardChoice,
  saveCardChoice,
  sessionCards,
  startCards,
  type CardChoice,
} from "../../state/cards";
import { Button } from "../../ui/button";
import { Chips, levelOptions } from "../../ui/choice";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";

export default function Cards() {
  const { known, target } = useApp((s) => s.course);
  const [choice, setChoice] = useState(cardChoice);
  const [count, setCount] = useState(0);

  function show(next: CardChoice) {
    setChoice(next);
    setCount(sessionCards(next).length);
  }
  // Again after a session, Settings or another level elsewhere.
  useFocusEffect(useCallback(() => show(cardChoice()), []));

  function choose(change: Partial<CardChoice>) {
    const next = { ...choice, ...change };
    saveCardChoice(next);
    show(next);
  }

  return (
    <Screen>
      <Text variant="title">{tr("I answer in")}</Text>
      <Chips<CardChoice["answerIn"]>
        options={[
          { value: "toKnown", label: tr(known.name) },
          { value: "toTarget", label: tr(target.name) },
          { value: "mixed", label: tr("Both") },
        ]}
        selected={[choice.answerIn]}
        onPress={(answerIn) => choose({ answerIn })}
      />
      <Text variant="title" style={{ marginTop: 12 }}>
        {tr("Level")}
      </Text>
      <Chips
        options={levelOptions}
        selected={choice.levels}
        onPress={(level) => {
          const rest = choice.levels.filter((l) => l !== level);
          if (rest.length === choice.levels.length) choose({ levels: [...rest, level] });
          else if (rest.length > 0) choose({ levels: rest });
        }}
      />
      <Text variant="large" style={{ marginTop: 12 }}>
        {tr("Cards in this session: {0}", count)}
      </Text>
      <Button label={tr("Start")} onPress={() => startCards(choice)} />
    </Screen>
  );
}
