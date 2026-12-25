import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AddKey } from "../../components/add-key";
import { skillHues, skillIcons, skillLabel, skillRoutes } from "../../components/skills";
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
  const tile = (skill: Skill, about: string, title = skillLabel(skill)) => (
    <Tile
      wide
      icon={skillIcons[skill]}
      hue={skillHues[skill]}
      title={title}
      about={about}
      onPress={() => router.push(skillRoutes[skill])}
    />
  );
  return (
    <Screen>
      <Text variant="headline">{tr("Practice")}</Text>
      {lesson.length > 0 &&
        tile("lesson", lesson.map((part) => part.title).join(", "), tr("Fix mistakes"))}
      {/* Without the AI, so they need no key. */}
      {tile("words", tr("Cards with the words you need next."))}
      {tile("speaking", tr("Say a sentence out loud."))}
      {hasKey ? (
        <>
          <Tile
            wide
            icon="record-voice-over"
            hue="teal"
            title={tr("Conversation")}
            about={tr("Talk with the tutor out loud, about real situations.")}
            onPress={() => router.push("/talk")}
          />
          {tile("rolePlay", tr("Talk in a real situation, word by word."))}
          {tile("writing", tr("Write in {0} and see what to fix.", language))}
          {tile("reading", tr("Read a short text at your level."))}
          {tile("listening", tr("Listen, then answer the questions."))}
        </>
      ) : (
        <AddKey about={tr("Opens conversations, role-play, writing, reading, listening and exams")} />
      )}
    </Screen>
  );
}
