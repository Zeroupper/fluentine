import { usePreventRemove } from "expo-router";
import { create } from "zustand";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Text } from "../ui/text";

type Question = { title: string; message: string; yes: string; no?: string };

const useAsked = create<{ asked?: Question & { answer: (sure: boolean) => void } }>()(() => ({}));

/** Asks at the bottom of the screen. Closing it is a no. */
export const confirm = (question: Question): Promise<boolean> =>
  new Promise((resolve) => {
    const answer = (sure: boolean) => {
      useAsked.setState({ asked: undefined });
      resolve(sure);
    };
    useAsked.setState({ asked: { ...question, answer } });
  });

/** Shows what `confirm` asks. Once in the app. */
export function ConfirmSheet() {
  const asked = useAsked((s) => s.asked);
  if (!asked) return null;
  const { title, message, yes, no = tr("Cancel"), answer } = asked;
  return (
    <Sheet onClose={() => answer(false)}>
      <Text variant="heading">{title}</Text>
      <Text>{message}</Text>
      <Button label={yes} onPress={() => answer(true)} />
      <Button kind="outlined" label={no} onPress={() => answer(false)} />
    </Sheet>
  );
}

/** Asks before leaving the screen while `active`. */
export const useConfirmLeave = (active: boolean) =>
  usePreventRemove(active, async ({ repeat }) => {
    const sure = await confirm({
      title: tr("Leave practice?"),
      message: tr("This session will end."),
      yes: tr("Leave"),
    });
    if (sure) repeat();
  });
