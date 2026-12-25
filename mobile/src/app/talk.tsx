import { Stack } from "expo-router";
import { useState } from "react";
import { scenes, type Scene } from "../ai/role-play";
import { useConfirmLeave } from "../components/confirm";
import { SceneCard } from "../components/scene-card";
import { TalkSession } from "../components/talk-session";
import { TaskEnd } from "../components/task-end";
import { toast } from "../device/dialogs";
import { canListen } from "../device/microphone";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { LevelPicker } from "../ui/choice";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";

/** Pick a situation, then talk it through out loud with the tutor. */
export default function TalkScreen() {
  const level = useApp((s) => s.level);
  const [picked, setPicked] = useState<{ scene?: Scene }>();
  const [isMarked, setIsMarked] = useState(false);
  useConfirmLeave(picked !== undefined && !isMarked);

  async function pick(scene?: Scene) {
    if (!(await canListen())) {
      return toast(
        tr(
          "Speech recognition is unavailable. Allow microphone access and install Google speech recognition.",
        ),
      );
    }
    setIsMarked(false);
    setPicked({ scene });
  }
  const pickAgain = () => setPicked(undefined);

  const title = <Stack.Screen options={{ title: tr("Conversation") }} />;
  if (picked) {
    return (
      <>
        {title}
        <TalkSession
          level={level}
          scene={picked.scene}
          onMarked={() => {
            setIsMarked(true);
            finishExercise("speaking");
          }}
          onSkip={pickAgain}
          title={(marks) => tr("You spoke at level {0}", marks.level.toUpperCase())}
          end={<TaskEnd onAgain={pickAgain} again={tr("Another conversation")} />}
        />
      </>
    );
  }
  return (
    <Screen>
      {title}
      <LevelPicker />
      <Text variant="title" style={{ marginTop: 12 }}>
        {tr("Pick a scene")}
      </Text>
      <SceneCard
        icon="casino"
        title={tr("Surprise me")}
        about={tr("A situation that fits why you learn.")}
        onPress={() => pick()}
      />
      {scenes.map((scene) => (
        <SceneCard
          key={scene.title}
          icon={scene.icon}
          title={tr(scene.title)}
          about={tr(scene.goal)}
          onPress={() => pick(scene)}
        />
      ))}
    </Screen>
  );
}
