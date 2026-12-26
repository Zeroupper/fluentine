import { Stack } from "expo-router";
import { useState } from "react";
import { Linking } from "react-native";
import { evaluateWriting } from "../ai/writing";
import { errorMessage } from "../components/use-request";
import { toast } from "../device/dialogs";
import { tr } from "../languages/tr";
import { removeApiKey, setApiKey, useApp } from "../state/app";
import { Button } from "../ui/button";
import { Card, Row } from "../ui/card";
import { Icon } from "../ui/icon";
import { Bottom, Screen } from "../ui/screen";
import { Input, Text } from "../ui/text";
import { useTheme } from "../ui/theme";
import { privacyPolicy } from "./about";

const test = () => evaluateWriting({ topic: "test", level: "a1" }, "", "This is a test.");

/** The saved key is never shown. */
export default function ApiKey() {
  const { verdicts } = useTheme();
  const hasKey = useApp((s) => s.hasKey);
  const [replacing, setReplacing] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  /** Reports how it went. */
  async function run(action: () => unknown, success: string) {
    setBusy(true);
    try {
      await action();
      toast(success);
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const save = () => {
    setApiKey(text.trim());
    setText("");
    setReplacing(false);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: tr("OpenRouter key") }} />
      <Text variant="large">
        {tr("The AI tutor runs on your own OpenRouter account. You only pay for what you use.")}
      </Text>
      {hasKey && !replacing ? (
        <>
          <Card color={verdicts.correct.background}>
            <Row>
              <Icon name="check-circle" size={30} color={verdicts.correct.text} />
              <Text variant="title" color={verdicts.correct.text} style={{ flex: 1 }}>
                {tr("Your own key is saved.")}
              </Text>
            </Row>
          </Card>
          <Button
            label={tr("Test connection")}
            busy={busy}
            onPress={() => run(test, tr("Test passed! The key and model work."))}
          />
          <Button
            kind="outlined"
            label={tr("Replace")}
            disabled={busy}
            onPress={() => setReplacing(true)}
          />
          <Button
            kind="text"
            label={tr("Delete")}
            disabled={busy}
            onPress={() => run(removeApiKey, tr("Saved API key deleted."))}
          />
        </>
      ) : (
        <>
          <Button
            kind="outlined"
            icon="open-in-new"
            label={tr("Get a key")}
            onPress={() => Linking.openURL("https://openrouter.ai/keys")}
          />
          <Text variant="title">{tr("Paste it here")}</Text>
          <Input
            value={text}
            onChangeText={setText}
            placeholder="sk-or-…"
            secureTextEntry
            autoCorrect={false}
            autoCapitalize="none"
          />
          <Text variant="small">
            {tr(
              "To correct and answer you, the AI tutor sends what you write and say in its exercises, with your level, goals and mistakes, to OpenRouter and the AI model it runs. Without a key nothing is sent there.",
            )}
          </Text>
          <Button
            kind="text"
            label={tr("Privacy policy")}
            onPress={() => Linking.openURL(privacyPolicy)}
          />
          <Bottom>
            <Button
              label={tr("Agree and save")}
              disabled={text.trim() === ""}
              busy={busy}
              onPress={() => run(save, tr("API key saved."))}
            />
          </Bottom>
        </>
      )}
    </Screen>
  );
}
