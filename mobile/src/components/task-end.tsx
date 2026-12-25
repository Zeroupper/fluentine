import { router } from "expo-router";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Bottom } from "../ui/screen";

/** Out of the task, back to the tabs. */
export const leaveTask = () => router.dismissAll();

type Props = {
  onAgain: () => void;
  /** What the second button says, if it is not simply all of it again. */
  again?: string;
};

/** What to do after any task. */
export const TaskEnd = ({ onAgain, again = tr("Try again") }: Props) => (
  <Bottom>
    <Button label={tr("Finish")} onPress={leaveTask} />
    <Button kind="outlined" label={again} onPress={onAgain} />
  </Bottom>
);
