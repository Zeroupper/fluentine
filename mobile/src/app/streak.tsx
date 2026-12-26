import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import LottieView from "lottie-react-native";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
  type HostInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { Confetti } from "../components/confetti";
import { Mascot } from "../components/mascot";
import { scarfWords } from "../core/mascot";
import { celebrate } from "../device/celebration";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { fonts, Text } from "../ui/text";

const flame = require("../../assets/animations/flame.json");
const unlit = require("../../assets/animations/unlit.json");
const ignite = require("../../assets/animations/ignite.json");

/** When things happen, in ms: the panda splats on the button, gets up with a fist
 * in the air, twists up into the flame, sets it on fire and lands on the number. */
const beat = { splat: 850, rise: 1400, launch: 2100, boom: 2650, land: 3400, stamp: 4350 };
const lastMs = 5400;

/** No colour at all until the blast. */
const grey = "#686c76";
const orange = "#ff8a00";

/** Shown after the first exercise of the day. A full week gets a bigger party. */
export default function Streak() {
  const streak = Math.max(
    1,
    useApp((s) => s.stats.streak),
  );
  const weeks = streak % 7 === 0 ? streak / 7 : 0;
  const insets = useSafeAreaInsets();
  const stage = useRef<HostInstance>(null);
  const button = useRef<HostInstance>(null);
  /** The middle of the stage, and how far below it the button is. */
  const [place, setPlace] = useState<{ middle: number; drop: number }>();
  const { clock, reached } = useBeats(place !== undefined);
  useEffect(celebrate, []);

  function measure() {
    stage.current?.measureInWindow((_x, top, _width, height) =>
      button.current?.measureInWindow((_, y) =>
        setPlace((known) => known ?? { middle: top + height / 2, drop: y - top - height }),
      ),
    );
  }

  const shake = track(clock, [
    [beat.land, 0],
    [beat.land + 40, 10],
    [beat.land + 100, -6],
    [beat.land + 170, 4],
    [beat.land + 250, 0],
  ]);
  const dip = track(clock, [
    [beat.splat, 0],
    [beat.splat + 70, 12],
    [beat.splat + 180, -4],
    [beat.splat + 280, 0],
    [beat.launch - 160, 0],
    [beat.launch - 40, 10],
    [beat.launch + 60, -8],
    [beat.launch + 200, 0],
  ]);
  return (
    <View style={{ flex: 1, backgroundColor: grey, overflow: "hidden" }} onLayout={measure}>
      <StatusBar style="light" />
      {place && <Flood clock={clock} middle={place.middle} />}
      <View
        style={{
          flex: 1,
          padding: 24,
          paddingTop: 24 + insets.top,
          paddingBottom: 24 + insets.bottom,
        }}
      >
        <Animated.View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            transform: [{ translateY: shake }],
          }}
        >
          <Stage
            ref={stage}
            clock={clock}
            reached={reached}
            drop={place?.drop ?? 0}
            dip={dip}
            party={weeks > 0}
          />
          <Count to={streak} clock={clock} />
          <Appear clock={clock} at={beat.land + 200}>
            <Text variant="headline" color="#ffffff" center>
              {streak === 1 ? tr("day streak started!") : tr("day streak!")}
            </Text>
          </Appear>
          <Appear clock={clock} at={beat.land + 450}>
            <Week streak={streak} clock={clock} />
          </Appear>
          <Appear clock={clock} at={beat.stamp + 250}>
            <Text variant="title" color="#ffffff" center>
              {streak === 1
                ? tr("Nice start. Come back tomorrow! 💪")
                : weeks === 1
                  ? tr("A whole week! You’re on fire! 🎉")
                  : weeks > 1
                    ? tr("{0} whole weeks! You’re on fire! 🎉", weeks)
                    : tr("Done for today. Keep it up! 💪")}
            </Text>
          </Appear>
        </Animated.View>
        <Animated.View style={{ zIndex: -1, transform: [{ translateY: dip }] }}>
          <View ref={button} collapsable={false}>
            <Button kind="white" label={tr("Continue")} onPress={() => router.back()} />
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const hits: Partial<Record<keyof typeof beat, Haptics.ImpactFeedbackStyle>> = {
  splat: Haptics.ImpactFeedbackStyle.Heavy,
  launch: Haptics.ImpactFeedbackStyle.Medium,
  boom: Haptics.ImpactFeedbackStyle.Heavy,
  land: Haptics.ImpactFeedbackStyle.Heavy,
  stamp: Haptics.ImpactFeedbackStyle.Light,
};

/** Everything moves by the one `clock`, in ms. `reached` is for what cannot. */
function useBeats(start: boolean) {
  const [clock] = useState(() => new Animated.Value(0));
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!start) return;
    const run = Animated.timing(clock, {
      toValue: lastMs,
      duration: lastMs,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start();
    const timers = Object.entries(beat).map(([name, ms]) =>
      setTimeout(() => {
        setNow(ms);
        const hit = hits[name as keyof typeof beat];
        if (hit) Haptics.impactAsync(hit);
      }, ms),
    );
    return () => {
      run.stop();
      timers.forEach(clearTimeout);
    };
  }, [clock, start]);
  return { clock, reached: (name: keyof typeof beat) => now >= beat[name] };
}

type Ease = (t: number) => number;
const speedUp: Ease = (t) => t * t;
const slowDown: Ease = (t) => 1 - (1 - t) ** 3;
/** Shoots past the end and swings back to it. */
const spring: Ease = (t) => 1 - Math.exp(-6 * t) * Math.cos(13 * t);

/** `keys` are at a time in ms, with how to get there. The native side only
 * knows straight lines, so a curve becomes many short ones. */
function track(clock: Animated.Value, keys: [ms: number, value: number, ease?: Ease][]) {
  const points = keys.flatMap(([ms, value, ease], i) => {
    if (!ease || i === 0) return [[ms, value]];
    const [fromMs, from] = keys[i - 1];
    return Array.from({ length: 32 }, (_, k) => (k + 1) / 32).map((t) => [
      fromMs + (ms - fromMs) * t,
      from + (value - from) * ease(t),
    ]);
  });
  return clock.interpolate({
    inputRange: points.map(([ms]) => ms),
    outputRange: points.map(([, value]) => value),
    extrapolate: "clamp",
  });
}

type Moment = [ms: number, value: number];

const ramp = (clock: Animated.Value, from: Moment, [ms, value]: Moment, ease?: Ease) =>
  track(clock, [from, [ms, value, ease]]);

const degrees = (clock: Animated.Value, keys: [ms: number, turn: number][]) =>
  clock.interpolate({
    inputRange: keys.map(([ms]) => ms),
    outputRange: keys.map(([, turn]) => `${turn}deg`),
    extrapolate: "clamp",
  });

type StageProps = {
  ref: Ref<HostInstance>;
  clock: Animated.Value;
  reached: (name: keyof typeof beat) => boolean;
  drop: number;
  /** How the button gives way under the panda. */
  dip: Animated.AnimatedInterpolation<number>;
  /** The confetti keeps coming. */
  party: boolean;
};

/** Where the panda turns into fire. */
function Stage({ ref, clock, reached, drop, dip, party }: StageProps) {
  const { height } = useWindowDimensions();
  const scarf = useApp((s) => s.stats.learned >= scarfWords);
  const size = Math.min(230, height * 0.25);
  const hover = -size * 0.2;
  /** There is some air under the panda in its picture. */
  const onButton = drop + size * 0.09;
  const { splat, rise, launch, boom, land } = beat;
  const blast = useRef<LottieView>(null);
  const burst = reached("boom");
  useEffect(() => {
    if (burst) blast.current?.play();
  }, [burst]);

  const y = track(clock, [
    [150, -height * 0.7],
    [splat, onButton, speedUp],
    [launch, onButton],
    [boom, hover, speedUp],
    [boom + 200, hover * 1.6, slowDown],
    [land - 170, hover * 1.7],
    [land, 0, speedUp],
  ]);
  // Squashed by the button, up on its feet, crouching for the launch, long in
  // the air, huge in the blast and squashed again by the number.
  const scaleX = track(clock, [
    [splat, 1],
    [splat + 60, 1.16],
    [splat + 170, 0.96],
    [splat + 280, 1],
    [rise - 90, 1],
    [rise, 1.2],
    [rise + 450, 1, spring],
    [launch - 160, 1],
    [launch - 40, 1.18],
    [launch + 80, 0.84],
    [boom, 0.88],
    [boom + 260, 1.4, slowDown],
    [land - 170, 1.3],
    [land - 20, 0.92],
    [land + 50, 1.28],
    [land + 700, 1, spring],
  ]);
  const scaleY = track(clock, [
    [splat, 1],
    [splat + 60, 0.7],
    [splat + 170, 1.07],
    [splat + 280, 1],
    [rise - 90, 1],
    [rise, 0.6],
    [rise + 450, 1, spring],
    [launch - 160, 1],
    [launch - 40, 0.72],
    [launch + 80, 1.22],
    [boom, 1.15],
    [boom + 260, 1.4, slowDown],
    [land - 170, 1.3],
    [land - 20, 1.15],
    [land + 50, 0.7],
    [land + 700, 1, spring],
  ]);
  /** Two turns around its own axis, seen from the front. */
  const twist = track(clock, [
    [launch - 40, 1],
    [boom, 0, (t) => 1 - Math.cos(4 * Math.PI * t)],
  ]);
  /** Falls head first, and leans until the fist points straight up. */
  const lean = degrees(clock, [
    [150, -50],
    [splat, 0],
    [launch - 40, 0],
    [launch + 120, 22],
    [land - 170, 22],
    [land, 0],
  ]);
  const pose = burst
    ? "blazing"
    : reached("rise")
      ? "heroic"
      : reached("splat")
        ? "flat"
        : "falling";
  return (
    <View
      ref={ref}
      collapsable={false}
      pointerEvents="none"
      // It flies in front of the number.
      style={{ height: size, width: size, zIndex: 1 }}
    >
      <Confetti thrown={reached("land")} forever={party} />
      <Animated.View
        style={[
          around(size * 2.3, size, 0.28),
          { opacity: ramp(clock, [boom, 1], [boom + 60, 0]) },
        ]}
      >
        <LottieView source={unlit} style={{ flex: 1 }} />
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transformOrigin: "50% 92%",
            transform: [{ translateY: Animated.add(y, dip) }, { scaleX }, { scaleY }],
          },
        ]}
      >
        <Animated.View
          style={[
            around(size * 2.3, size, 0.28),
            {
              transformOrigin: "50% 80%",
              transform: [{ scale: ramp(clock, [boom, 0], [boom + 260, 1], slowDown) }],
            },
          ]}
        >
          <LottieView source={flame} autoPlay style={{ flex: 1 }} />
        </Animated.View>
        <SpeedLines clock={clock} size={size} />
        {/* Two views, as Android skews one that does both. */}
        <Animated.View style={{ transform: [{ scaleX: twist }] }}>
          <Animated.View style={{ transformOrigin: "50% 56%", transform: [{ rotate: lean }] }}>
            <Mascot pose={pose} scarf={scarf} size={size} playing />
          </Animated.View>
        </Animated.View>
      </Animated.View>
      <LottieView ref={blast} source={ignite} loop={false} style={around(size * 3, size, 0.14)} />
    </View>
  );
}

/** Trail below the panda as it flies. */
function SpeedLines({ clock, size }: { clock: Animated.Value; size: number }) {
  const { launch, boom } = beat;
  return (
    <Animated.View
      style={{
        position: "absolute",
        top: size * 0.95,
        width: size,
        flexDirection: "row",
        justifyContent: "center",
        gap: size * 0.09,
        transformOrigin: "top",
        opacity: track(clock, [
          [launch + 160, 0],
          [launch + 260, 0.8],
          [boom - 60, 0.8],
          [boom, 0],
        ]),
        transform: [{ scaleY: ramp(clock, [launch + 160, 0.1], [boom, 1]) }],
      }}
    >
      {[0.45, 0.8, 1, 0.7, 0.5].map((length, i) => (
        <View
          key={i}
          style={{
            width: 5,
            height: size * length,
            borderRadius: 3,
            backgroundColor: "#ffffff",
          }}
        />
      ))}
    </Animated.View>
  );
}

/** A square of `side` around the middle of one of `size`, `up` by a part of it. */
const around = (side: number, size: number, up: number) =>
  ({
    position: "absolute",
    width: side,
    height: side,
    left: (size - side) / 2,
    top: (size - side) / 2 - up * size,
  }) as const;

const dot = 100;
/** Small and scaled up, as Android keeps a bitmap of it. */
const raysSize = 400;
const rays = Array.from({ length: 12 }, (_, i) => {
  const at = (turn: number) => [turn * 30, turn * 30 + 15].map((d) => (d * Math.PI) / 180);
  const [a, b] = at(i).map((r) => `${100 + 100 * Math.cos(r)} ${100 + 100 * Math.sin(r)}`);
  return `M100 100L${a}L${b}Z`;
}).join("");

/** The blast turns the grey orange, with slowly turning rays of light. */
function Flood({ clock, middle }: { clock: Animated.Value; middle: number }) {
  const { height } = useWindowDimensions();
  const { boom } = beat;
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 40_000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const cover = (2.4 * height) / dot;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: middle,
        width: "100%",
        height: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          width: dot,
          height: dot,
          borderRadius: dot / 2,
          backgroundColor: orange,
          opacity: ramp(clock, [boom, 0], [boom + 20, 1]),
          transform: [{ scale: ramp(clock, [boom, 0.5], [boom + 240, cover], speedUp) }],
        }}
      />
      <Animated.View
        style={{
          position: "absolute",
          width: raysSize,
          height: raysSize,
          opacity: ramp(clock, [boom + 150, 0], [boom + 600, 1]),
          transform: [
            { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) },
            { scale: (2 * height) / raysSize },
          ],
        }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id="light" cx="100" cy="100" r="60" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#ffd84a" stopOpacity={0.7} />
              <Stop offset="1" stopColor="#ffb31f" stopOpacity={0.15} />
            </RadialGradient>
          </Defs>
          <Path d={rays} fill="url(#light)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

type AppearProps = { clock: Animated.Value; at: number; children: ReactNode };

/** Slides up into its place. */
const Appear = ({ clock, at, children }: AppearProps) => (
  <Animated.View
    style={{
      opacity: ramp(clock, [at, 0], [at + 200, 1]),
      transform: [{ translateY: ramp(clock, [at, 30], [at + 500, 0], spring) }],
    }}
  >
    {children}
  </Animated.View>
);

const digitHeight = 100;

/** Yesterday's number waits in grey; the panda stamps today's. */
function Count({ to, clock }: { to: number; clock: Animated.Value }) {
  const { boom, land } = beat;
  return (
    <View accessible accessibilityLabel={String(to)} style={{ height: digitHeight }}>
      <Digits
        value={to - 1}
        style={{
          position: "absolute",
          alignSelf: "center",
          color: "#8d919b",
          opacity: ramp(clock, [boom - 100, 1], [boom, 0]),
        }}
      />
      <Digits
        value={to}
        style={{
          color: "#ffffff",
          textShadowColor: "#b84a00",
          textShadowOffset: { width: 0, height: 5 },
          textShadowRadius: 1,
          opacity: ramp(clock, [land, 0], [land + 30, 1]),
          transform: [
            {
              scale: track(clock, [
                [land, 0.3],
                [land + 130, 1.4],
                [land + 750, 1, spring],
              ]),
            },
          ],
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
        // Room for the shadow.
        paddingHorizontal: 20,
        fontSize: value > 999 ? 76 : 100,
        fontFamily: fonts[900],
        textAlign: "center",
      },
      style,
    ]}
  >
    {value}
  </Animated.Text>
);

const slot = 36;

/** The seven days up to the next full week, with a stamp for each one done. */
function Week({ streak, clock }: { streak: number; clock: Animated.Value }) {
  const today = (streak - 1) % 7;
  const { stamp } = beat;
  return (
    <View
      accessible
      accessibilityLabel={`${today + 1} / 7`}
      style={{ flexDirection: "row", gap: 6, marginVertical: 10 }}
    >
      {Array.from({ length: 7 }, (_, i) => (
        <View key={i} style={[circle, { backgroundColor: "#b84a0066" }]}>
          <Text variant="label" color="#ffffffb0">
            {streak - today + i}
          </Text>
          {i <= today && (
            <Animated.View
              style={[
                circle,
                {
                  position: "absolute",
                  backgroundColor: i === today ? "#ffffff" : "#ffd84a",
                },
                i === today && {
                  opacity: ramp(clock, [stamp - 150, 0], [stamp - 60, 1]),
                  transform: [
                    {
                      scale: track(clock, [
                        [stamp - 150, 3],
                        [stamp, 0.8],
                        [stamp + 600, 1, spring],
                      ]),
                    },
                  ],
                },
              ]}
            >
              <Icon name="check" size={24} color="#d95f00" />
            </Animated.View>
          )}
        </View>
      ))}
    </View>
  );
}

const circle = {
  width: slot,
  height: slot,
  borderRadius: slot / 2,
  alignItems: "center",
  justifyContent: "center",
} as const;
