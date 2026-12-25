import { router, type Href } from "expo-router";
import { AddKey } from "../../components/add-key";
import { skillHues, skillIcons, skillLabel } from "../../components/skills";
import type { Skill } from "../../core/answers";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";
import { Tile } from "../../ui/tile";

export default function Practice() {
  const hasKey = useApp((s) => s.hasKey);
  const language = tr(useApp((s) => s.course).target.name);
  const tile = (skill: Skill, about: string, href: Href) => (
    <Tile
      wide
      icon={skillIcons[skill]}
      hue={skillHues[skill]}
      title={skillLabel(skill)}
      about={about}
      onPress={() => router.push(href)}
    />
  );
  return (
    <Screen>
      <Text variant="headline">{tr("Practice")}</Text>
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
