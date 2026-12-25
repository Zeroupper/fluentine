import { usePreventRemove } from "expo-router";
import { Alert, Platform, ToastAndroid } from "react-native";
import { tr } from "../languages/tr";

export const toast = (message: string) =>
  Platform.OS === "android" ? ToastAndroid.show(message, ToastAndroid.LONG) : Alert.alert(message);

type Question = { title: string; message: string; yes: string; no?: string };

export const confirm = ({ title, message, yes, no = tr("Cancel") }: Question): Promise<boolean> =>
  new Promise((answer) =>
    Alert.alert(
      title,
      message,
      [
        { text: no, style: "cancel", onPress: () => answer(false) },
        { text: yes, onPress: () => answer(true) },
      ],
      { cancelable: true, onDismiss: () => answer(false) },
    ),
  );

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
