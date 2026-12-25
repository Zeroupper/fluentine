import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { AddKey } from "../../components/add-key";
import { skillHues, skillIcons, skillLabel } from "../../components/skills";
import type { Skill } from "../../core/answers";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { personalLesson } from "../../state/lesson";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { Tile } from "../../ui/tile";

export default function Practice() {
  const hasKey = useApp((s) => s.hasKey);
  const language = tr(useApp((s) => s.course).target.name);
  const [lesson, setLesson] = useState(personalLesson);
  useFocusEffect(useCallback(() => setLesson(personalLesson()), []));
  const tile = (skill: Skill, about: string, href: Href, title = skillLabel(skill)) => (
    <Tile
      wide
      icon={skillIcons[skill]}
      hue={skillHues[skill]}
      title={title}
      about={about}
      onPress={() => router.push(href)}
    />
  );
  return (
    <Screen>
      <Text variant="headline">{tr("Practice")}</Text>
      {lesson.length > 0 &&
        tile("lesson", lesson.map((part) => part.title).join(", "), "/lesson", tr("Fix mistakes"))}
      {/* Without the AI, so they need no key. */}
      {tile("words", tr("Cards with the words you need next."), "/vocabulary")}
      {tile("speaking", tr("Say a sentence out loud."), "/speaking")}
      {hasKey ? (
        <>
          {tile("rolePlay", tr("Talk in a real situation, word by word."), "/role-play")}
          {tile("writing", tr("Write in {0} and see what to fix.", language), "/writing")}
          {tile("reading", tr("Read a short text at your level."), "/reading")}
          {tile("listening", tr("Listen, then answer the questions."), "/listening")}
        </>
      ) : (
        <AddKey about={tr("Opens role-play, writing, reading, listening and exams")} />
      )}
    </Screen>
  );
}
