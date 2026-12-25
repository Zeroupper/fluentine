import { useApp } from "../state/app";
import { Fill, Row } from "../ui/card";
import { ProgressBar } from "../ui/progress";
import { Text } from "../ui/text";

/** How many words are learned in each level. */
export function LevelProgress() {
  const levels = useApp((s) => s.stats.levels);
  return levels
    .filter((l) => l.words > 0)
    .map((l) => (
      <Row key={l.level}>
        <Text variant="label">{l.level.toUpperCase()}</Text>
        <Fill>
          <ProgressBar value={l.learned / l.words} />
        </Fill>
        <Text>
          {l.learned} / {l.words}
        </Text>
      </Row>
    ));
}
