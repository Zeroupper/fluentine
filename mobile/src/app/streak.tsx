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
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import { Confetti } from "../components/confetti";
import { HeroPanda } from "../components/hero-panda";
import { Mascot } from "../components/mascot";
import { scarfWords } from "../core/mascot";
import { celebrate } from "../device/celebration";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { fonts, Text } from "../ui/text";

const flame = require("../../assets/animations/flame.json");
const ignite = require("../../assets/animations/ignite.json");

/** When things happen, in ms: the panda splats on the button, gets up as a hero,
 * puts a fist in the air, twists up to the top, stops there, bursts into fire and
 * lands on the number. The sound is mixed to the same times: tool/streak-sound. */
const beat = {
  splat: 850,
  rise: 1350,
  fist: 1620,
  launch: 2150,
  top: 2800,
  boom: 3050,
  land: 3800,
  stamp: 4700,
};
const lastMs = 5800;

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
  const started = place !== undefined;
  const { clock, reached } = useBeats(started);
  const party = weeks > 0;
  useEffect(() => (started ? celebrate(party) : undefined), [started, party]);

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
            party={party}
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
  fist: Haptics.ImpactFeedbackStyle.Light,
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
  const { splat, rise, fist, launch, top, boom, land } = beat;
  const blast = useRef<LottieView>(null);
  const burst = reached("boom");
  useEffect(() => {
    if (burst) blast.current?.play();
  }, [burst]);

  const y = track(clock, [
    [150, -height * 0.7],
    [splat, onButton, speedUp],
    [launch, onButton],
    [top, hover, slowDown],
    [boom, hover],
    [boom + 200, hover * 1.6, slowDown],
    [land - 170, hover * 1.7],
    [land, 0, speedUp],
  ]);
  // Squashed by the button, up on its feet, stretching with the fist, crouching
  // for the launch, long in the air, tense at the top, huge in the blast and
  // squashed again by the number.
  const scaleX = track(clock, [
    [splat, 1],
    [splat + 60, 1.16],
    [splat + 170, 0.96],
    [splat + 280, 1],
    [rise - 90, 1],
    [rise, 1.22],
    [rise + 260, 1, spring],
    [fist + 70, 0.93],
    [fist + 260, 1],
    [launch - 220, 1],
    [launch - 60, 1.2],
    [launch + 60, 0.8],
    [top - 150, 0.94],
    [top, 1],
    [boom - 40, 0.86],
    [boom, 0.86],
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
    [rise, 0.58],
    [rise + 260, 1, spring],
    [fist + 70, 1.1],
    [fist + 260, 1],
    [launch - 220, 1],
    [launch - 60, 0.7],
    [launch + 60, 1.25],
    [top - 150, 1.08],
    [top, 1],
    [boom - 40, 0.86],
    [boom, 0.86],
    [boom + 260, 1.4, slowDown],
    [land - 170, 1.3],
    [land - 20, 1.15],
    [land + 50, 0.7],
    [land + 700, 1, spring],
  ]);
  const tumble = clock.interpolate({
    inputRange: [150, splat],
    outputRange: ["-50deg", "0deg"],
    extrapolate: "clamp",
  });
  const flight = track(clock, [
    [launch - 60, 0],
    [launch + 60, 1],
    [land - 100, 1],
    [land, 0],
  ]);
  return (
    <View
      ref={ref}
      collapsable={false}
      pointerEvents="none"
      // It flies in front of the number.
      style={{ height: size, width: size, zIndex: 1 }}
    >
      <Confetti thrown={reached("land")} forever={party} />
      <Dust clock={clock} size={size} y={onButton} />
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
        <Glow clock={clock} size={size} />
        <Wind clock={clock} />
        {reached("rise") ? (
          <HeroPanda
            size={size}
            spin={ramp(clock, [launch - 130, 0], [top, 3], slowDown)}
            fist={ramp(clock, [fist, 0], [fist + 420, 1], spring)}
            flight={flight}
            fire={burst}
          />
        ) : (
          <Animated.View style={{ transformOrigin: "50% 56%", transform: [{ rotate: tumble }] }}>
            <Mascot
              pose={reached("splat") ? "flat" : "falling"}
              scarf={scarf}
              size={size}
              playing
            />
          </Animated.View>
        )}
        <Whirl clock={clock} />
      </Animated.View>
      <LottieView ref={blast} source={ignite} loop={false} style={around(size * 3, size, 0.14)} />
    </View>
  );
}

/** The first light, just before the blast. */
function Glow({ clock, size }: { clock: Animated.Value; size: number }) {
  const { top, boom } = beat;
  return (
    <Animated.View
      style={[
        around(size * 1.9, size, 0),
        {
          opacity: track(clock, [
            [top - 60, 0],
            [boom, 1],
            [boom + 200, 0],
          ]),
          transform: [{ scale: ramp(clock, [top - 60, 0.4], [boom, 1.1], speedUp) }],
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="glow" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#fff3b0" stopOpacity={1} />
            <Stop offset="0.5" stopColor="#ffb31f" stopOpacity={0.6} />
            <Stop offset="1" stopColor="#ff8a00" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={50} cy={50} r={50} fill="url(#glow)" />
      </Svg>
    </Animated.View>
  );
}

const gusts = [
  [52, 0.55],
  [74, 0.85],
  [100, 1],
  [127, 0.75],
  [149, 0.5],
];

/** Thins out below the panda as it flies. */
function Wind({ clock }: { clock: Animated.Value }) {
  const { launch, top } = beat;
  return (
    <Animated.View
      style={{
        position: "absolute",
        top: "98%",
        width: "100%",
        height: "110%",
        transformOrigin: "top",
        opacity: track(clock, [
          [launch + 60, 0],
          [launch + 120, 0.7],
          [top - 260, 0.7],
          [top - 60, 0],
        ]),
        transform: [
          {
            scaleY: track(clock, [
              [launch + 60, 0.2],
              [launch + 240, 1],
              [top - 60, 0.3],
            ]),
          },
        ],
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 200 220">
        <Defs>
          <LinearGradient id="gust" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={0.9} />
            <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {gusts.map(([x, length]) => (
          <Path
            key={x}
            d={`M${x - 5} 5A5 5 0 0 1 ${x + 5} 5L${x} ${210 * length}Z`}
            fill="url(#gust)"
          />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** Swooshes around the panda as it twists. */
function Whirl({ clock }: { clock: Animated.Value }) {
  const { launch, top } = beat;
  return [62, 108, 152].map((y, i) => {
    const start = launch - 60 + 70 * i;
    const left = i === 1 ? 16 : 28;
    return (
      <Animated.View
        key={y}
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: track(clock, [
              [start, 0],
              [start + 60, 0.9],
              [top - 330 + 40 * i, 0.9],
              [top - 150 + 40 * i, 0],
            ]),
            transform: [
              { rotate: i === 1 ? "9deg" : "-9deg" },
              {
                scaleX: track(clock, [
                  [start, 0.4],
                  [start + 120, 1.05],
                  [top, 0.85],
                ]),
              },
            ],
          },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 200 200">
          <Path
            d={`M${left} ${y}Q100 ${y + 44} ${200 - left} ${y}Q100 ${y + 30} ${left} ${y}Z`}
            fill="#ffffff"
          />
        </Svg>
      </Animated.View>
    );
  });
}

const puffs = [-1, -0.62, -0.3, 0.3, 0.62, 1];

/** Blown off the button by the launch. */
function Dust({ clock, size, y }: { clock: Animated.Value; size: number; y: number }) {
  const { launch } = beat;
  return puffs.map((x) => {
    const side = size * (0.3 - 0.12 * Math.abs(x));
    const end = launch + 480;
    return (
      <Animated.View
        key={x}
        style={{
          position: "absolute",
          left: (size - side) / 2,
          top: size * 0.92 + y - side / 2,
          width: side,
          height: side,
          borderRadius: side / 2,
          backgroundColor: "#c9ccd4",
          opacity: ramp(clock, [launch, 0], [launch + 30, 0.8]),
          transform: [
            { translateX: ramp(clock, [launch, 0.2 * x * size], [end, 0.75 * x * size], slowDown) },
            { translateY: ramp(clock, [launch, 0], [end, -size * 0.12], slowDown) },
            {
              scale: track(clock, [
                [launch, 0.3],
                [launch + 120, 1],
                [end, 0],
              ]),
            },
          ],
        }}
      />
    );
  });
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
