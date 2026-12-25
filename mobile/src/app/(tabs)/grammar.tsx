import { router } from "expo-router";
import { topics } from "../../core/answers";
import { levels } from "../../core/level";
import { findWeakSpots } from "../../core/weak-spots";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { Icon } from "../../ui/icon";
import { Group, ListRow } from "../../ui/list";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function Grammar() {
  const { verdicts } = useTheme();
  const { grammar, finishedLessons, answers } = useApp();
  const weak = new Set(findWeakSpots(answers, Date.now()).map((s) => s.topic));
  return (
    <Screen>
      <Text variant="headline">{tr("Grammar")}</Text>
      {levels.map((level) => {
        const lessons = grammar.filter((l) => l.level === level);
        if (lessons.length === 0) return null;
        const done = lessons.filter((l) => finishedLessons.has(l.id)).length;
        return (
          <Group key={level} title={`${level.toUpperCase()} · ${done} / ${lessons.length}`}>
            {lessons.map(({ id, title, subtitle }) => {
              const isWeak = weak.has(topics.grammar + id);
              return (
                <ListRow
                  key={id}
                  start={
                    finishedLessons.has(id) ? (
                      <Icon name="check-circle" size={30} color={verdicts.correct.text} />
                    ) : (
                      <Icon name="radio-button-unchecked" size={30} />
                    )
                  }
                  title={title}
                  about={subtitle}
                  end={
                    isWeak ? (
                      <Text variant="small" weight={800} color={verdicts.wrong.text}>
                        {tr("Needs work")}
                      </Text>
                    ) : undefined
                  }
                  onPress={() => router.push({ pathname: "/grammar/[id]", params: { id } })}
                />
              );
            })}
          </Group>
        );
      })}
    </Screen>
  );
}
