import { Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { MicButton } from "../components/mic-button";
import { leaveTask } from "../components/task-end";
import { showWord, Words } from "../components/words";
import { topics } from "../core/answers";
import { levels } from "../core/level";
import {
  failuresToDrop,
  failuresToSkip,
  levelAfter,
  levelBefore,
  readSpeakingProgress,
  sentencesToPromote,
} from "../core/speaking";
import { spellNumbers } from "../core/numbers";
import { addHeard, matchedWords, saidRight } from "../core/spoken";
import { courseSetting, setCourseSetting } from "../data/settings";
import { toast } from "../device/dialogs";
import { canListen, listen, type Listening } from "../device/microphone";
import { playVerdict } from "../device/sounds";
import { praise, speak, stopSpeaking } from "../device/speech";
import { tr } from "../languages/tr";
import { logAnswer, useApp } from "../state/app";
import { finishExercise } from "../state/exercise";
import { Button } from "../ui/button";
import { Card, Fill, Row } from "../ui/card";
import { Icon, IconButton } from "../ui/icon";
import { ProgressBar } from "../ui/progress";
import { Bottom, Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { useTheme } from "../ui/theme";

const sentencesPerExercise = 5;
const flame = (streak: number) =>
  streak === 0 ? "#9e9e9e" : streak < 3 ? "#ff9800" : streak < 5 ? "#ff5722" : "#f44336";

/** Say sentence after sentence. A run of good ones goes up a level. */
export default function Speaking() {
  const theme = useTheme();
  const { db, course } = useApp();
  const sentences = course.content().speakingSentences;
  const [progress, setProgress] = useState(() =>
    readSpeakingProgress(courseSetting(db, "speaking_progress")),
  );
  const [best, setBest] = useState(() => Number(courseSetting(db, "speaking_best")) || 0);
  const [phase, setPhase] = useState<"idle" | "listening" | "correct" | "wrong">("idle");
  const [heard, setHeard] = useState("");
  const [failures, setFailures] = useState(0);
  const [streak, setStreak] = useState(0);
  const [levelUp, setLevelUp] = useState(false);
  const [available, setAvailable] = useState(true);
  const [celebration, setCelebration] = useState<string>();
  const round = useRef<Listening>(null);
  const said = useRef(0);

  const { level } = progress;
  const pool = sentences.filter((s) => s.level === level);
  const target = pool[progress[level] % pool.length].text;

  useEffect(() => {
    canListen().then(setAvailable);
    return () => {
      round.current?.cancel();
      stopSpeaking();
    };
  }, []);

  function saveProgress(next: typeof progress) {
    setProgress(next);
    setCourseSetting(db, "speaking_progress", JSON.stringify(next));
  }

  /** With the microphone off, or it would hear the right answer. */
  function example() {
    if (phase === "listening") {
      round.current?.cancel();
      setHeard("");
      setPhase("idle");
    }
    speak(target);
  }

  function toggle() {
    if (phase === "listening") return round.current?.stop();
    stopSpeaking();
    setHeard("");
    setPhase("listening");
    let segments: string[] = [];
    let latest = "";
    round.current = listen(course.target.locale, {
      onHeard: ([best]) => {
        segments = addHeard(segments, best);
        latest = spellNumbers(segments.join(" "), course.target, target).trim();
        setHeard(latest);
        if (matchedWords(latest, target).every(Boolean)) {
          round.current?.cancel();
          judge(latest);
        }
      },
      onEnd: (error) => {
        if (!error) return judge(latest);
        // Not the learner's fault, so it is no attempt.
        setPhase("idle");
        toast(tr("Speech recognition error ({0}).", error));
      },
    });
  }

  function judge(heard: string) {
    const right = saidRight(heard, target);
    const firstTry = failures === 0;
    logAnswer({
      skill: "speaking",
      topic: topics.sentence + target,
      question: tr("Say it out loud"),
      given: heard,
      correct: target,
      right,
      firstTry,
    });
    setPhase(right ? "correct" : "wrong");
    playVerdict(right);
    if (right) {
      praise();
      if (firstTry) extendStreak();
      if (++said.current % sentencesPerExercise === 0) finishExercise();
      return;
    }
    setStreak(0);
    setFailures(failures + 1);
    const easier = levelBefore(level);
    if (failures + 1 >= failuresToDrop && easier) {
      saveProgress({ ...progress, level: easier });
      startSentence();
      toast(tr("That was tough — back to level {0}.", easier.toUpperCase()));
    }
  }

  function extendStreak() {
    const next = streak + 1;
    setStreak(next);
    if (next > best) {
      setBest(next);
      setCourseSetting(db, "speaking_best", String(next));
    }
    const harder = levelAfter(level);
    if (next % sentencesToPromote === 0 && harder) {
      setLevelUp(true); // not before the learner moves on
      setCelebration(tr("🎉 LEVEL UP!\nNext: {0}", harder.toUpperCase()));
    } else if (next >= 3) {
      setCelebration(`🔥 ${next}`);
    }
  }

  function startSentence() {
    setFailures(0);
    setHeard("");
    setPhase("idle");
  }

  function next() {
    round.current?.cancel();
    stopSpeaking();
    saveProgress({
      ...progress,
      [level]: progress[level] + 1,
      level: (levelUp && levelAfter(level)) || level,
    });
    setLevelUp(false);
    startSentence();
  }

  function skip() {
    setStreak(0);
    next();
    toast(tr("Skipped — streak reset."));
  }

  const listening = phase === "listening";
  const matched = matchedWords(heard, target);
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: tr("Speaking") }} />
      <Screen>
        <Card>
          <Row>
            {Array.from({ length: streak >= 10 ? 3 : streak >= 5 ? 2 : 1 }, (_, i) => (
              <Icon
                key={i}
                name="local-fire-department"
                size={28 + Math.min(streak, 12) * 2}
                color={flame(streak)}
              />
            ))}
            <Fill>
              <Text variant="title" color={streak > 0 ? flame(streak) : undefined}>
                {streak === 0 ? tr("Start a streak!") : tr("In a row: {0}", streak)}
              </Text>
              <Text variant="small">
                {levelAfter(level)
                  ? tr(
                      "Best: {0} · {1} to level up",
                      best,
                      sentencesToPromote - (streak % sentencesToPromote),
                    )
                  : tr("Best: {0} · Top level 🏆", best)}
              </Text>
            </Fill>
          </Row>
        </Card>
        <Card style={{ gap: 6 }}>
          <Text variant="title">{tr("Progress — level {0}", level.toUpperCase())}</Text>
          {levels.map((l) => {
            const count = sentences.filter((s) => s.level === l).length;
            const done = Math.min(progress[l], count);
            if (count === 0) return null;
            return (
              <Row key={l}>
                <Text color={l === level ? theme.accent : undefined}>{l.toUpperCase()}</Text>
                <Fill>
                  <ProgressBar value={done / count} />
                </Fill>
                <Text>
                  {done}/{count}
                </Text>
              </Row>
            );
          })}
        </Card>
        {!available && (
          <Text color={theme.verdicts.wrong.text}>
            {tr(
              "Speech recognition is unavailable. Allow microphone access and install Google speech recognition.",
            )}
          </Text>
        )}
        <Words>{tr("Say it out loud:")}</Words>
        <Card>
          <Row>
            <Text size={26} weight={800} style={{ flex: 1 }}>
              {target.split(/\s+/).map((word, i) => (
                <Text
                  key={i}
                  size={26}
                  color={
                    matched[i]
                      ? theme.verdicts.correct.text
                      : phase === "wrong"
                        ? theme.verdicts.wrong.text
                        : undefined
                  }
                  weight={800}
                  onLongPress={() => showWord({ tokens: target.split(/(?<=\s)/), index: i })}
                >
                  {word}{" "}
                </Text>
              ))}
            </Text>
            <IconButton name="volume-up" label={tr("Listen")} onPress={example} />
          </Row>
        </Card>
        {heard !== "" && (
          <View>
            <Text variant="label">{tr("I heard:")}</Text>
            <Words>{`“${heard}”`}</Words>
          </View>
        )}
        {phase === "wrong" && (
          <Result
            right={false}
            text={tr("Not a match. Try again. (Attempt {0})", failures)}
          />
        )}
        <Bottom>
          {phase === "correct" ? (
            <>
              <Result right text={tr("Correct! Well pronounced.")} />
              <Button icon="skip-next" label={tr("Next sentence")} onPress={next} />
              <Button
                kind="outlined"
                label={tr("Finish")}
                onPress={() => {
                  next(); // or this sentence would be asked again
                  leaveTask();
                }}
              />
            </>
          ) : (
            <>
              <MicButton listening={listening} disabled={!available} onPress={toggle} />
              <Words variant="small" center>
                {listening ? tr("Speak now… tap when you are done") : tr("Tap the microphone")}
              </Words>
            </>
          )}
          {phase !== "correct" && failures >= failuresToSkip && (
            <Button
              kind="outlined"
              icon="skip-next"
              label={tr("Skip — lose the streak")}
              onPress={skip}
            />
          )}
        </Bottom>
      </Screen>
      {celebration && (
        <PopOver key={celebration} text={celebration} onDone={() => setCelebration(undefined)} />
      )}
    </View>
  );
}

function Result({ right, text }: { right: boolean; text: string }) {
  const tint = useTheme().verdicts[right ? "correct" : "wrong"];
  return (
    <Row style={{ padding: 14, borderRadius: 16, backgroundColor: tint.background }}>
      <Icon name={right ? "check-circle" : "cancel"} color={tint.text} />
      <Text color={tint.text} style={{ flex: 1 }}>
        {text}
      </Text>
    </Row>
  );
}

/** Pops over the screen for a moment. */
function PopOver({ text, onDone }: { text: string; onDone: () => void }) {
  const [size] = useState(() => new Animated.Value(0));
  const done = useRef(onDone);
  useEffect(() => {
    const animation = Animated.sequence([
      Animated.spring(size, { toValue: 1, friction: 4, useNativeDriver: true }),
      Animated.delay(900),
      Animated.timing(size, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => finished && done.current());
    return () => animation.stop();
  }, [size]);
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View
        style={{
          paddingHorizontal: 28,
          paddingVertical: 20,
          borderRadius: 20,
          backgroundColor: "#ff5722",
          transform: [{ scale: size }],
        }}
      >
        <Text variant="headline" color="#ffffff" center>
          {text}
        </Text>
      </Animated.View>
    </View>
  );
}
