import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable } from "react-native";
import { AddKey } from "../../components/add-key";
import { Words } from "../../components/words";
import { examResult, minimumPercent, passAveragePercent, passedLevels } from "../../core/exam";
import { shortDate } from "../../core/lesson";
import { levels, type Level } from "../../core/level";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { pastExams, startedExam } from "../../state/exams";
import { Button } from "../../ui/button";
import { Card, Divider, Fill, Row } from "../../ui/card";
import { Chips, levelOptions } from "../../ui/choice";
import { Icon } from "../../ui/icon";
import { Bottom, Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

/** Pick a level, or look back at an exam. The exam itself has a screen without
 * tabs, so that nothing leads out of it by accident. */
export default function ExamTab() {
  const { verdicts } = useTheme();
  const { hasKey, level: current } = useApp();
  const [picked, setPicked] = useState<Level>();
  const level = picked ?? current;
  const [past, setPast] = useState(pastExams);
  useFocusEffect(useCallback(() => setPast(pastExams()), []));
  const passed = passedLevels(past);
  return (
    <Screen>
      <Text variant="headline">{tr("Level exam")}</Text>
      <Words variant="large">
        {tr(
          "Five parts, each on its own screen: 20 grammar, 20 vocabulary, two reading texts, two recordings and two writing tasks. You can move back and forth between screens and submit everything at the end. The AI marks it and explains every mistake.",
        )}
      </Words>
      <Text variant="title">{tr("Level")}</Text>
      <Chips options={levelOptions} selected={[level]} onPress={setPicked} />
      {levels.map((l) => {
        const done = passed.includes(l);
        return (
          <Row key={l} gap={8}>
            <Icon
              name={done ? "verified" : "lock-outline"}
              color={done ? verdicts.correct.text : undefined}
            />
            <Text>
              {done
                ? tr("{0} passed", l.toUpperCase())
                : tr("{0} not passed yet", l.toUpperCase())}
            </Text>
          </Row>
        );
      })}
      <Card style={{ gap: 6 }}>
        <Text variant="title">{tr("To pass")}</Text>
        <Text>{tr("• At least {0}% in every part", minimumPercent)}</Text>
        <Text>{tr("• An average of at least {0}%", passAveragePercent)}</Text>
      </Card>
      {hasKey ? (
        <Bottom>
          <Button
            icon="play-arrow"
            label={tr("Start exam")}
            onPress={() => {
              startedExam.set({ level });
              router.push("/sit-exam");
            }}
          />
        </Bottom>
      ) : (
        <AddKey about={tr("Needed for writing, reading and exams")} />
      )}
      {past.length > 0 && (
        <>
          <Divider />
          <Text variant="title">{tr("Past exams")}</Text>
          <Text>{tr("Open one to see the marked answers.")}</Text>
          {past.map((attempt) => {
            const result = examResult(attempt);
            const tint = verdicts[result.passed ? "correct" : "wrong"];
            return (
              <Pressable
                key={attempt.taken_at}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: "/sit-exam", params: { taken: attempt.taken_at } })
                }
                style={{ paddingVertical: 10 }}
              >
                <Row>
                  <Icon name={result.passed ? "verified" : "replay"} color={tint.text} />
                  <Fill>
                    <Text>
                      {attempt.exam.isWeekly && `${tr("Weekly test")} `}
                      {attempt.exam.level.toUpperCase()} — {result.average}%
                    </Text>
                    <Text variant="small">{shortDate(attempt.at)}</Text>
                  </Fill>
                  <Icon name="chevron-right" />
                </Row>
              </Pressable>
            );
          })}
        </>
      )}
    </Screen>
  );
}
