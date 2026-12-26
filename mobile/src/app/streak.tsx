import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import LottieView from "lottie-react-native";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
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
          <Count to={streak} start={landed} />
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

const flame = require("../../assets/animations/flame.json");
const ignite = require("../../assets/animations/ignite.json");

/** An ember that ducks and then flares up above the number, smaller on a small
 * screen. Its light and sparks reach far outside it. */
function Fire({ lit }: { lit: boolean }) {
  const { run: glow } = useRun(400);
  const { run: flare } = useRun(1000, { easing: Easing.linear, start: lit });
  // Loaded before it is needed, or it would come late.
  const burst = useRef<LottieView>(null);
  useEffect(() => {
    if (lit) burst.current?.play();
  }, [lit]);
  const at = (outputRange: number[]) =>
    flare.interpolate({ inputRange: [0, 0.08, 0.28, 0.46, 0.68, 1], outputRange });
  return (
    <View
      pointerEvents="none"
      style={{ flexShrink: 1, height: 250, aspectRatio: 1, alignItems: "center" }}
    >
      <Animated.View
        style={[
          reach,
          {
            opacity: glow,
            transformOrigin: "50% 80%",
            transform: [
              { scaleX: at([0.2, 0.24, 0.8, 1.14, 0.96, 1]) },
              { scaleY: at([0.2, 0.1, 1.28, 0.88, 1.05, 1]) },
            ],
          },
        ]}
      >
        <LottieView source={flame} autoPlay style={{ flex: 1 }} />
      </Animated.View>
      <LottieView ref={burst} source={ignite} loop={false} style={[reach, { bottom: "-60%" }]} />
    </View>
  );
}

/** The flame stands at 80% of the height of its drawing; the burst is in the
 * middle of its own. */
const reach = { position: "absolute", bottom: "-34%", width: "170%", height: "170%" } as const;

function FadeIn({ delay, children }: { delay: number; children: ReactNode }) {
  const { run } = useRun(400, { delay });
  return <Animated.View style={{ alignSelf: "stretch", opacity: run }}>{children}</Animated.View>;
}

const digitHeight = 100;

/** The blast blows yesterday's number away and today's punches in. */
function Count({ to, start }: { to: number; start: boolean }) {
  const { run } = useRun(900, { easing: Easing.linear, start });
  const at = (outputRange: number[]) =>
    run.interpolate({ inputRange: [0, 0.12, 0.24, 0.4, 0.56, 0.74, 1], outputRange });
  return (
    <View accessible accessibilityLabel={String(to)} style={{ height: digitHeight }}>
      <Digits
        value={to - 1}
        style={{
          position: "absolute",
          alignSelf: "center",
          opacity: at([1, 0.7, 0, 0, 0, 0, 0]),
          transform: [{ scale: at([1, 0.8, 0.4, 0.4, 0.4, 0.4, 0.4]) }],
        }}
      />
      <Digits
        value={to}
        style={{
          opacity: at([0, 0, 1, 1, 1, 1, 1]),
          transform: [{ scale: at([0.2, 0.2, 0.7, 1.45, 0.88, 1.06, 1]) }],
        }}
      />
    </View>
  );
}

type DigitsProps = { value: number; style: ComponentProps<typeof Animated.Text>["style"] };

const Digits = ({ value, style }: DigitsProps) => (
  <Animated.Text
    allowFontScaling={false}
    style={[
      {
        height: digitHeight,
        lineHeight: digitHeight,
        // Room for the glow.
        paddingHorizontal: 30,
        fontSize: 96,
        fontFamily: fonts[900],
        textAlign: "center",
        color: "#ffffff",
        textShadowColor: "#ff7a2b",
        textShadowRadius: 22,
      },
      style,
    ]}
  >
    {value}
  </Animated.Text>
);
