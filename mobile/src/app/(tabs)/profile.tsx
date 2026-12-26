import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable } from "react-native";
import { confirm } from "../../components/confirm";
import { courses } from "../../courses";
import { setAppSetting } from "../../data/settings";
import { toast } from "../../device/dialogs";
import { pickProgress, saveProgress, shareProgress } from "../../device/progress-file";
import { tr } from "../../languages/tr";
import {
  restoreProgress,
  setTextScale,
  switchCourse,
  textScales,
  useApp,
} from "../../state/app";
import { sessionSize } from "../../state/cards";
import { Row } from "../../ui/card";
import { Group, ListRow } from "../../ui/list";
import { Screen } from "../../ui/screen";
import { Sheet } from "../../ui/sheet";
import { Text } from "../../ui/text";
import { useTheme } from "../../ui/theme";

export default function Profile() {
  const hasKey = useApp((s) => s.hasKey);
  return (
    <Screen>
      <Text variant="headline">{tr("Profile")}</Text>
      <Group>
        <ListRow
          icon="insights"
          hue="teal"
          title={tr("Your progress")}
          about={tr("Your words, your week and your mistakes")}
          onPress={() => router.push("/progress")}
        />
      </Group>
      <Group title={tr("Learning")}>
        <CourseSetting />
        <SessionSetting />
        <ListRow
          icon="speed"
          hue="teal"
          title={tr("Check my level")}
          about={tr("A few questions, from easy to hard")}
          onPress={() => router.push("/level-check")}
        />
        <ListRow
          icon="flag"
          hue="coral"
          title={tr("Your goals")}
          about={tr("Why you learn and how much time you have")}
          onPress={() => router.push("/goals")}
        />
      </Group>
      <Group title={tr("AI tutor")}>
        <ListRow
          icon="vpn-key"
          hue="purple"
          title={tr("OpenRouter key")}
          about={hasKey ? undefined : tr("Needed for writing, reading and exams")}
          value={hasKey ? tr("Saved") : tr("Add")}
          onPress={() => router.push("/api-key")}
        />
      </Group>
      <Group title={tr("Look")}>
        <TextSizeSetting />
      </Group>
      <BackupSetting />
      <Group title={tr("More")}>
        <ListRow icon="tune" title={tr("Advanced")} onPress={() => router.push("/advanced")} />
        <ListRow
          icon="info"
          title={tr("About and licences")}
          onPress={() => router.push("/about")}
        />
      </Group>
    </Screen>
  );
}

type PickerProps<T> = {
  /** The row that opens it. */
  row: Omit<Parameters<typeof ListRow>[0], "onPress">;
  about?: string;
  options: { value: T; title: string; about?: string; start?: ReactNode }[];
  selected: T;
  onPick: (value: T) => void;
};

/** A row that opens a list to pick one from. */
function Picker<T extends string | number>(props: PickerProps<T>) {
  const { row, about, options, selected, onPick } = props;
  const [open, setOpen] = useState(false);
  return (
    <>
      <ListRow {...row} onPress={() => setOpen(true)} />
      {open && (
        <Sheet onClose={() => setOpen(false)}>
          <Text variant="heading">{row.title}</Text>
          {about && <Text>{about}</Text>}
          <Group>
            {options.map(({ value, ...option }) => (
              <ListRow
                key={value}
                {...option}
                selected={value === selected}
                onPress={() => {
                  setOpen(false);
                  if (value !== selected) onPick(value);
                }}
              />
            ))}
          </Group>
        </Sheet>
      )}
    </>
  );
}

function CourseSetting() {
  const current = useApp((s) => s.course);
  return (
    <Picker
      row={{
        icon: "translate",
        hue: "blue",
        title: tr("Language"),
        value: `${tr(current.target.name)} ${current.flag}`,
      }}
      about={tr("Each language keeps its own progress.")}
      options={courses.map((c) => ({
        value: c.id,
        title: c.title,
        start: <Text variant="headline">{c.flag}</Text>,
      }))}
      selected={current.id}
      onPick={(id) => switchCourse(courses.find((c) => c.id === id)!)}
    />
  );
}

function SessionSetting() {
  const [size, setSize] = useState(sessionSize);
  // Any number could be typed in here once, so the saved one stays on offer.
  const [sizes] = useState(() => [...new Set([10, 20, 30, 50, size])].sort((a, b) => a - b));
  return (
    <Picker
      row={{ icon: "style", hue: "orange", title: tr("Cards per session"), value: String(size) }}
      options={sizes.map((value) => ({ value, title: String(value) }))}
      selected={size}
      onPick={(next) => {
        setSize(next);
        setAppSetting("session_size", String(next));
      }}
    />
  );
}

const textStep = 0.1;

/** The screen itself shows what the size looks like. */
function TextSizeSetting() {
  const { field } = useTheme();
  const scale = useApp((s) => s.textScale);
  const step = (label: string, size: number, by: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() =>
        setTextScale(Math.min(textScales.max, Math.max(textScales.min, scale + by)))
      }
      style={({ pressed }) => ({
        width: 52,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
        backgroundColor: field,
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <Text weight={900} style={{ fontSize: size, lineHeight: size * 1.35 }}>
        A
      </Text>
    </Pressable>
  );
  return (
    <ListRow
      icon="format-size"
      hue="green"
      title={tr("Text size")}
      end={
        <Row gap={4}>
          {step(tr("Smaller"), 16, -textStep)}
          {step(tr("Larger"), 26, textStep)}
        </Row>
      }
    />
  );
}

function BackupSetting() {
  const course = useApp((s) => s.course);

  async function save() {
    if (await saveProgress(course)) toast(tr("Saved"));
  }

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
    <Group title={tr("Backup")}>
      <ListRow
        icon="save-alt"
        hue="blue"
        title={tr("Save to a file")}
        onPress={() => run(save)}
      />
      <ListRow
        icon="share"
        hue="blue"
        title={tr("Send the file")}
        onPress={() => run(() => shareProgress(course))}
      />
      <ListRow
        icon="restore"
        hue="blue"
        title={tr("Restore from a file")}
        onPress={() => run(restore)}
      />
    </Group>
  );
}
