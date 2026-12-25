import { Pressable } from "react-native";
import type { GrammarSection } from "../courses";
import { speak } from "../device/speech";
import { Card, Fill, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";
import { Words } from "./words";

/** A grammar rule with its examples; tap one to hear it. */
export const Rule = ({ section }: { section: GrammarSection }) => (
  <Card style={{ gap: 8 }}>
    <Words isKnown variant="title">{section.heading}</Words>
    <Words isKnown>{section.body}</Words>
    {section.examples?.map(({ target, known }) => (
      <Pressable
        key={target}
        accessibilityRole="button"
        onPress={() => speak(target)}
        style={{ paddingVertical: 6 }}
      >
        <Row>
          <Icon name="volume-up" />
          <Fill>
            <Words variant="large" onPress={() => speak(target)}>
              {target}
            </Words>
            <Text variant="small">{known}</Text>
          </Fill>
        </Row>
      </Pressable>
    ))}
  </Card>
);
