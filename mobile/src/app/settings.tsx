import { router, Stack } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { evaluateWriting } from "../ai/writing";
import { errorMessage } from "../components/use-request";
import { courses } from "../courses";
import { aiModel, defaultModel, setAppSetting } from "../data/settings";
import { confirm, toast } from "../device/dialogs";
import { pickProgress, shareProgress } from "../device/progress-file";
import { tr } from "../languages/tr";
import {
  removeApiKey,
  restoreProgress,
  setApiKey,
  setTextScale,
  setTheme,
  switchCourse,
  textScales,
  useApp,
  type ThemeName,
} from "../state/app";
import { sessionSize } from "../state/cards";
import { Button } from "../ui/button";
import { Card, Divider, Fill, Row } from "../ui/card";
import { Chips } from "../ui/choice";
import { Icon, IconButton } from "../ui/icon";
import { Radio } from "../ui/radio";
import { Screen } from "../ui/screen";
import { Input, Text } from "../ui/text";
import { themes, useTheme } from "../ui/theme";

export default function Settings() {
  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Settings") }} />
      <CourseSetting />
      <Divider />
      <ApiKeySetting />
      <Divider />
      <TextSizeSetting />
      <Divider />
      <SessionSetting />
      <Divider />
      <ThemeSetting />
      <Divider />
      <ProgressSetting />
      <Divider />
      <Advanced />
      <LinkRow title={tr("About and licences")} onPress={() => router.push("/about")} />
    </Screen>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ gap: 8 }}>
    <Text variant="title">{title}</Text>
    {children}
  </View>
);

function LinkRow({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ paddingVertical: 12 }}>
      <Row>
        <Text style={{ flex: 1 }}>{title}</Text>
        <Icon name="chevron-right" />
      </Row>
    </Pressable>
  );
}

function CourseSetting() {
  const { primary } = useTheme();
  const current = useApp((s) => s.course);
  return (
    <Section title={tr("I want to learn")}>
      <Text>{tr("Each language keeps its own progress.")}</Text>
      {courses.map((course) => (
        <Card
          key={course.id}
          onPress={() => course.id !== current.id && switchCourse(course)}
        >
          <Row>
            <Text variant="headline">{course.flag}</Text>
            <Text variant="title" style={{ flex: 1 }}>
              {course.title}
            </Text>
            {course.id === current.id && <Icon name="check-circle" size={28} color={primary} />}
          </Row>
        </Card>
      ))}
    </Section>
  );
}

/** The saved key is never shown. */
function ApiKeySetting() {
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
  const test = () => evaluateWriting({ topic: "test", level: "a1" }, "", "This is a test.");

  return (
    <Section title={tr("OpenRouter API key")}>
      <Row gap={8}>
        <Icon
          name={hasKey ? "check-circle" : "cancel"}
          color={hasKey ? verdicts.correct.text : undefined}
        />
        <Text>{hasKey ? tr("Your own key is saved.") : tr("Not set.")}</Text>
      </Row>
      {hasKey && !replacing ? (
        <>
          <Button
            kind="outlined"
            label={tr("Test connection")}
            busy={busy}
            onPress={() => run(test, tr("Test passed! The key and model work."))}
          />
          <Row>
            <Button
              kind="text"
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
          </Row>
        </>
      ) : (
        <>
          <Input
            value={text}
            onChangeText={setText}
            placeholder="sk-or-…"
            secureTextEntry
            autoCorrect={false}
            autoCapitalize="none"
          />
          <Text variant="small">{tr("Get a key at openrouter.ai/keys")}</Text>
          <Button
            label={tr("Save")}
            disabled={text.trim() === ""}
            busy={busy}
            onPress={() => run(save, tr("API key saved."))}
          />
        </>
      )}
    </Section>
  );
}

const textStep = 0.1;

function TextSizeSetting() {
  const scale = useApp((s) => s.textScale);
  const change = (by: number) =>
    setTextScale(Math.min(textScales.max, Math.max(textScales.min, scale + by)));
  return (
    <Section title={tr("Text size")}>
      <Text>{tr("Preview: text in the app will be this size.")}</Text>
      <Row gap={20}>
        <IconButton
          name="remove-circle-outline"
          size={40}
          label={tr("Smaller")}
          onPress={() => change(-textStep)}
        />
        <Text variant="title">{Math.round(scale * 100)}%</Text>
        <IconButton
          name="add-circle-outline"
          size={40}
          label={tr("Larger")}
          onPress={() => change(textStep)}
        />
      </Row>
    </Section>
  );
}

function SessionSetting() {
  const [size, setSize] = useState(sessionSize);
  // Any number could be typed in here once, so the saved one stays on offer.
  const [sizes] = useState(() => [...new Set([10, 20, 30, 50, size])].sort((a, b) => a - b));
  return (
    <Section title={tr("Cards per session")}>
      <Chips
        options={sizes.map((value) => ({ value, label: String(value) }))}
        selected={[size]}
        onPress={(next) => {
          setSize(next);
          setAppSetting("session_size", String(next));
        }}
      />
    </Section>
  );
}

function ThemeSetting() {
  const theme = useApp((s) => s.theme);
  return (
    <Section title={tr("Theme")}>
      {(Object.keys(themes) as ThemeName[]).map((name) => (
        <Radio
          key={name}
          label={tr(themes[name].title)}
          about={tr(themes[name].about)}
          selected={theme === name}
          onPress={() => setTheme(name)}
        />
      ))}
    </Section>
  );
}

function ProgressSetting() {
  const course = useApp((s) => s.course);

  async function restore() {
    const file = await pickProgress();
    if (!file) return;
    const sure = await confirm({
      title: tr("Replace your progress?"),
      message: tr(
        "The progress in {0} on this phone is replaced by the file.",
        tr(file.course.target.name),
      ),
      yes: tr("Replace"),
    });
    if (sure) restoreProgress(file.course, file.bytes);
  }

  const run = (action: () => Promise<void>) =>
    action().catch((e) => {
      console.warn("Progress file:", e);
      toast(tr("That did not work. Your progress has not changed."));
    });

  return (
    <Section title={tr("Your progress")}>
      <Text>{tr("Save it to a file to move it to another phone.")}</Text>
      <Button label={tr("Save progress")} onPress={() => run(() => shareProgress(course))} />
      <Button kind="outlined" label={tr("Restore progress")} onPress={() => run(restore)} />
    </Section>
  );
}

function Advanced() {
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState(aiModel);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ paddingVertical: 12 }}
      >
        <Row>
          <Fill>
            <Text>{tr("Advanced")}</Text>
          </Fill>
          <Icon name={open ? "expand-less" : "expand-more"} />
        </Row>
      </Pressable>
      {open && (
        <>
          <Text variant="label">{tr("AI model")}</Text>
          <Input
            value={model}
            onChangeText={setModel}
            onEndEditing={() => setAppSetting("ai_model", model.trim())}
            autoCorrect={false}
            autoCapitalize="none"
            size={16}
          />
          <Text variant="small">{tr("e.g. {0}", defaultModel)}</Text>
          <LinkRow title={tr("View streak screen")} onPress={() => router.push("/streak")} />
        </>
      )}
    </>
  );
}
