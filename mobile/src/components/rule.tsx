import type { GrammarSection } from "../courses";
import { speak } from "../device/speech";
import { Card, Fill, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Pressable } from "../ui/pressable";
import { Text } from "../ui/text";

/** A grammar rule with its examples; tap one to hear it. */
export const Rule = ({ section }: { section: GrammarSection }) => (
  <Card style={{ gap: 8 }}>
    <Text variant="title">{section.heading}</Text>
    <Text>{section.body}</Text>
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
            <Text variant="large">{target}</Text>
            <Text variant="small" known>
              {known}
            </Text>
          </Fill>
        </Row>
      </Pressable>
    ))}
  </Card>
);
