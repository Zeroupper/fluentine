import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import LottieView from "lottie-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Confetti } from "../components/confetti";
import { Mascot } from "../components/mascot";
import { Thunderstorm } from "../components/thunderstorm";
import { scarfWords } from "../core/mascot";
import { celebrate } from "../device/celebration";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { fonts, Text } from "../ui/text";

/** Shown after the first exercise of the day. A full week gets a bigger party. */
export default function Streak() {
  const streak = Math.max(
    1,
    useApp((s) => s.stats.streak),
  );
  const weeks = streak % 7 === 0 ? streak / 7 : 0;
  const insets = useSafeAreaInsets();
  // The panda lands on the number, which sets off everything else.
  const { run: fall, done: landed } = useRun(600, { delay: 400, easing: easeIn });
  useEffect(celebrate, []);
  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }, [landed]);

  return (
    <View style={{ flex: 1, backgroundColor: "#0b0b14" }}>
      <StatusBar style="light" />
      <Thunderstorm />
      <View
        style={{
          flex: 1,
          alignItems: "center",
          padding: 32,
          paddingTop: 32 + insets.top,
          paddingBottom: 32 + insets.bottom,
        }}
      >
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}>
          <View style={{ alignItems: "center", marginBottom: -36, zIndex: 1 }}>
            <Fire lit={landed} />
            <Confetti thrown={landed} forever={weeks > 0} />
            <LandingPanda fall={fall} landed={landed} />
          </View>
          <Rollover to={streak} start={landed} />
          <Text variant="heading" color="#ffffff" center>
            {streak === 1 ? tr("day streak started!") : tr("day streak!")}
          </Text>
          <FadeIn delay={1400}>
            <Text color="#ffe0b2" center>
              {streak === 1
                ? tr("Nice start. Come back tomorrow! 💪")
                : weeks === 1
                  ? tr("A whole week! You’re on fire! 🎉")
                  : weeks > 1
                    ? tr("{0} whole weeks! You’re on fire! 🎉", weeks)
                    : tr("Done for today. Keep it up! 💪")}
            </Text>
          </FadeIn>
        </View>
        <FadeIn delay={1900}>
          <Button kind="white" label={tr("Continue")} onPress={() => router.back()} />
        </FadeIn>
      </View>
      <Flash />
    </View>
  );
}

const easeOut = Easing.out(Easing.cubic);
const easeIn = Easing.in(Easing.quad);

/** Runs from 0 to 1, once. */
function useRun(duration: number, { delay = 0, easing = easeOut, start = true } = {}) {
  const [run] = useState(() => new Animated.Value(0));
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!start) return;
    const animation = Animated.timing(run, {
      toValue: 1,
      duration,
      delay,
      easing,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => setDone(finished));
    return () => animation.stop();
  }, [run, duration, delay, easing, start]);
  return { run, done };
}

const pandaSize = 220;

/** Falls from the sky, lands heavily and starts to jump for joy. */
function LandingPanda({ fall, landed }: { fall: Animated.Value; landed: boolean }) {
  const { height } = useWindowDimensions();
  const scarf = useApp((s) => s.stats.learned >= scarfWords);
  const { run: squash, done: steady } = useRun(350, { easing: Easing.linear, start: landed });
  const stretch = (heights: number[]) =>
    squash.interpolate({ inputRange: [0, 0.3, 0.7, 1], outputRange: heights });
  return (
    <Animated.View
      style={{
        transformOrigin: "50% 92%",
        transform: [
          { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] }) },
          { scaleX: stretch([0.92, 1.25, 0.95, 1]) },
          { scaleY: stretch([1.1, 0.7, 1.06, 1]) },
        ],
      }}
    >
      <Mascot mood="excited" scarf={scarf} size={pandaSize} playing={steady} onDark />
    </Animated.View>
  );
}

/** Flares up behind the panda. */
function Fire({ lit }: { lit: boolean }) {
  const { run } = useRun(500, { start: lit });
  return (
    <Animated.View
      style={{
        position: "absolute",
        bottom: 10,
        opacity: run,
        transformOrigin: "50% 100%",
        transform: [{ scale: run }],
      }}
    >
      <LottieView
        source={require("../../assets/animations/fire.json")}
        autoPlay
        style={{ width: 340, height: 340 }}
      />
    </Animated.View>
  );
}

/** Lightning strikes the screen into place. */
function Flash() {
  const { run } = useRun(600);
  const opacity = run.interpolate({
    inputRange: [0, 0.3, 0.35, 1],
    outputRange: [0.9, 0.2, 1, 0],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: "#ffffff", opacity }]}
    />
  );
}

function FadeIn({ delay, children }: { delay: number; children: ReactNode }) {
  const { run } = useRun(400, { delay });
  return <Animated.View style={{ alignSelf: "stretch", opacity: run }}>{children}</Animated.View>;
}

const digitHeight = 100;

/** Yesterday's number gives way to today's, like an odometer. */
function Rollover({ to, start }: { to: number; start: boolean }) {
  const { run } = useRun(700, { start });
  const translateY = run.interpolate({ inputRange: [0, 1], outputRange: [0, -digitHeight] });
  const yesterday = run.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  return (
    <View accessible accessibilityLabel={String(to)} style={{ height: digitHeight, overflow: "hidden" }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Digits value={to - 1} opacity={yesterday} />
        <Digits value={to} opacity={run} />
      </Animated.View>
    </View>
  );
}

const Digits = (props: { value: number; opacity: Animated.AnimatedInterpolation<number> }) => (
  <Animated.Text
    allowFontScaling={false}
    style={{
      height: digitHeight,
      lineHeight: digitHeight,
      fontSize: 88,
      fontFamily: fonts[900],
      textAlign: "center",
      color: "#ffffff",
      opacity: props.opacity,
    }}
  >
    {props.value}
  </Animated.Text>
);
