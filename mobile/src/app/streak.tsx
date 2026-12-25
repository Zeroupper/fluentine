import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import LottieView from "lottie-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Confetti } from "../components/confetti";
import { Mascot } from "../components/mascot";
import { StarrySky } from "../components/starry-sky";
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
  // The panda lands on the button, which sets off everything else.
  const { run: fall, done: landed } = useRun(800, { delay: 400, easing: easeIn });
  useEffect(celebrate, []);
  useEffect(() => {
    if (landed) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }, [landed]);

  return (
    <View style={{ flex: 1, backgroundColor: "#2a2f66" }}>
      <StatusBar style="light" />
      <StarrySky />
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
          <Fire lit={landed} />
          <Rollover to={streak} start={landed} />
          <Text variant="heading" color="#ffffff" center>
            {streak === 1 ? tr("day streak started!") : tr("day streak!")}
          </Text>
          <FadeIn delay={1600}>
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
        <Splat fall={fall} landed={landed} forever={weeks > 0}>
          <Button label={tr("Continue")} onPress={() => router.back()} />
        </Splat>
      </View>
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

const pandaSize = 190;

type SplatProps = {
  fall: Animated.Value;
  landed: boolean;
  /** The confetti keeps coming. */
  forever: boolean;
  children: ReactNode;
};

/** The panda falls from the sky and flops on its side over what is below it.
 * Then it gets up and claps, as if nothing happened. */
function Splat({ fall, landed, forever, children }: SplatProps) {
  const { height } = useWindowDimensions();
  const scarf = useApp((s) => s.stats.learned >= scarfWords);
  const { run: lie, done: rested } = useRun(1600, { easing: Easing.linear, start: landed });
  const { run: push, done: pushed } = useRun(250, { start: rested });
  const { run: rise } = useRun(450, { easing: Easing.linear, start: pushed });
  const at = (run: Animated.Value, inputRange: number[], outputRange: number[]) =>
    run.interpolate({ inputRange, outputRange });

  const bounce = [0, 0.07, 0.17, 0.28, 1];
  const turn = (run: Animated.Value, from: number, to: number) =>
    run.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${to}deg`] });
  // Falls, bounces, pushes itself up and springs to sitting. It changes to
  // sitting while squashed, where the eye does not catch it.
  const transform = !landed
    ? [{ translateY: at(fall, [0, 1], [-height, 0]) }, { rotate: turn(fall, -50, 0) }]
    : !rested
      ? [
          { translateY: at(lie, bounce, [0, 0, -14, 0, 0]) },
          { scaleX: at(lie, bounce, [1.04, 1.14, 0.97, 1.01, 1]) },
          { scaleY: at(lie, bounce, [0.92, 0.75, 1.06, 0.98, 1]) },
        ]
      : !pushed
        ? [
            { rotate: turn(push, 0, 14) },
            { scaleX: at(push, [0, 1], [1, 0.85]) },
            { scaleY: at(push, [0, 1], [1, 0.7]) },
          ]
        : [
            { scaleX: at(rise, [0, 0.4, 0.7, 1], [1.1, 0.93, 1.02, 1]) },
            { scaleY: at(rise, [0, 0.4, 0.7, 1], [0.7, 1.12, 0.96, 1]) },
          ];
  const dip = at(lie, bounce, [0, 12, -4, 0, 0]);
  return (
    <Animated.View style={{ alignSelf: "stretch", transform: [{ translateY: dip }] }}>
      <View
        pointerEvents="none"
        style={{
          alignSelf: "center",
          // There is nothing above its ears and below its feet.
          marginTop: -pandaSize * 0.15,
          marginBottom: -pandaSize * 0.12,
          zIndex: 1,
        }}
      >
        <Confetti thrown={landed} forever={forever} />
        <Animated.View
          style={{
            // Squashes against the button, tumbles around its middle.
            transformOrigin: landed ? "50% 88%" : "50% 56%",
            transform,
          }}
        >
          <Mascot
            pose={!landed ? "falling" : pushed ? "clapping" : "flat"}
            scarf={scarf}
            size={pandaSize}
            playing
          />
        </Animated.View>
      </View>
      {children}
    </Animated.View>
  );
}

/** Flares up above the number, smaller on a small screen. */
function Fire({ lit }: { lit: boolean }) {
  const { run } = useRun(500, { start: lit });
  return (
    <Animated.View
      style={{
        flexShrink: 1,
        width: 190,
        height: 190,
        marginBottom: -20,
        opacity: run,
        transformOrigin: "50% 100%",
        transform: [{ scale: run }],
      }}
    >
      <LottieView
        source={require("../../assets/animations/fire.json")}
        autoPlay
        style={{ width: "100%", height: "100%" }}
      />
    </Animated.View>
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
    <View
      accessible
      accessibilityLabel={String(to)}
      style={{ height: digitHeight, overflow: "hidden" }}
    >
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
