import { router, type Href } from "expo-router";
import { skillIcons, skillLabel } from "../../components/skills";
import type { Skill } from "../../core/answers";
import { tr } from "../../languages/tr";
import { useApp } from "../../state/app";
import { Button } from "../../ui/button";
import { Card, Fill, Row } from "../../ui/card";
import { RoundIcon } from "../../ui/icon";
import { Screen } from "../../ui/screen";
import { Text } from "../../ui/text";

export default function Practice() {
  const hasKey = useApp((s) => s.hasKey);
  const language = tr(useApp((s) => s.course).target.name);
  return (
    <Screen>
      {/* Without the AI, so it needs no key. */}
      <Tile skill="speaking" about={tr("Say a sentence out loud.")} href="/speaking" />
      {hasKey ? (
        <>
          <Tile
            skill="rolePlay"
            about={tr("Talk in a real situation, word by word.")}
            href="/role-play"
          />
          <Tile
            skill="writing"
            about={tr("Write in {0} and see what to fix.", language)}
            href="/writing"
          />
          <Tile
            skill="reading"
            about={tr("Read a short text at your level.")}
            href="/reading"
          />
          <Tile
            skill="listening"
            about={tr("Listen, then answer the questions.")}
            href="/listening"
          />
          <Tile skill="exam" about={tr("The full exam for A1, A2 or B1.")} href="/exam" />
        </>
      ) : (
        <>
          <Text>{tr("To use the rest, add your OpenRouter API key in Settings.")}</Text>
          <Button label={tr("Open Settings")} onPress={() => router.push("/settings")} />
        </>
      )}
    </Screen>
  );
}

const Tile = ({ skill, about, href }: { skill: Skill; about: string; href: Href }) => (
  <Card onPress={() => router.push(href)}>
    <Row gap={16}>
      <RoundIcon name={skillIcons[skill]} />
      <Fill>
        <Text variant="heading">{skillLabel(skill)}</Text>
        <Text>{about}</Text>
      </Fill>
    </Row>
  </Card>
);
