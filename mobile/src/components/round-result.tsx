import { tr } from "../languages/tr";
import { ProgressRing } from "../ui/progress";
import { Text } from "../ui/text";

/** How a round of tasks went. */
export const RoundResult = ({ right, total }: { right: number; total: number }) => (
  <>
    <ProgressRing value={total === 0 ? 0 : right / total} />
    <Text variant="headline" center>
      {tr("{0} of {1} right first time", right, total)}
    </Text>
  </>
);
