import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import type { Mood } from "../core/mascot";
import { useTheme } from "../ui/theme";

/** Everything is drawn on a square of this size. */
const canvas = 200;
const cycleMs = 4000;
const ground = 185;

const white = "#ffffff";
const edge = "#dfe5f1";
const pink = "#ffb3c1";

/** Where something is at a moment of the cycle, from 0 to 1. A cycle ends as it
 * starts. */
type Motion = (t: number) => number;

const wave =
  (times: number, size: number, middle = 0): Motion =>
  (t) =>
    middle + size * Math.sin(2 * Math.PI * times * t);

const hops = 4;
/** Off the ground in the middle of a hop, from 0 to 1. */
const air: Motion = (t) => {
  const p = ((t * hops) % 1) / 0.7;
  return p < 1 ? 4 * p * (1 - p) : 0;
};
/** Lands heavily and springs back. */
const landing: Motion = (t) => {
  const p = ((t * hops) % 1) - 0.7;
  return p > 0 ? Math.sin((p / 0.3) * Math.PI) : 0;
};
const blink: Motion = (t) => 1 - 0.9 * Math.max(0, 1 - Math.abs(t - 0.9) / 0.025);

type Moves = {
  y: Motion;
  stretch: Motion;
  /** Degrees up from hanging; below zero, in front of the chest. */
  leftArm: Motion;
  rightArm: Motion;
};

const hanging: Motion = () => 10;

const moves: Record<Mood, Moves> = {
  waving: {
    y: () => 0,
    stretch: wave(1, 0.015, 1),
    leftArm: hanging,
    rightArm: wave(5, 14, 140),
  },
  excited: {
    y: (t) => -26 * air(t),
    stretch: (t) => 1 + 0.04 * air(t) - 0.1 * landing(t),
    leftArm: (t) => 120 + 25 * air(t),
    rightArm: (t) => 120 + 25 * air(t),
  },
  worried: {
    y: () => 0,
    stretch: wave(4, 0.012, 1),
    leftArm: wave(8, 4, -75),
    rightArm: wave(8, -4, -75),
  },
  sad: { y: () => 0, stretch: wave(1, 0.015, 0.98), leftArm: hanging, rightArm: hanging },
  sleepy: { y: () => 0, stretch: wave(1, 0.025, 0.98), leftArm: hanging, rightArm: hanging },
};

const samples = Array.from({ length: 121 }, (_, i) => i / 120);

/** The native side only knows straight lines, so a motion becomes many short
 * ones. */
const along = (clock: Animated.Value, motion: Motion) =>
  clock.interpolate({ inputRange: samples, outputRange: samples.map(motion) });
const turning = (clock: Animated.Value, motion: Motion) =>
  clock.interpolate({ inputRange: samples, outputRange: samples.map((t) => `${motion(t)}deg`) });

function useClock(mood: Mood, playing: boolean) {
  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!playing) return;
    clock.setValue(0);
    const loop = Animated.loop(
      Animated.timing(clock, {
        toValue: 1,
        duration: cycleMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    let stopped = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!reduced && !stopped) loop.start();
    });
    return () => {
      stopped = true;
      loop.stop();
    };
  }, [clock, mood, playing]);
  return clock;
}

type Props = {
  mood: Mood;
  scarf: boolean;
  size: number;
  playing: boolean;
  /** Stands on something dark whatever the theme. */
  onDark?: boolean;
};

/** A little panda, drawn in layers that each move on their own. */
export function Mascot({ mood, scarf, size, playing, onDark }: Props) {
  const clock = useClock(mood, playing);
  // The black parts must stand out from a dark screen too.
  const { dark } = useTheme();
  const black = dark || onDark ? "#4a5070" : "#33364a";
  const move = moves[mood];
  const unit = size / canvas;
  const headY = mood === "sad" ? 6 : 0;
  return (
    <View style={{ width: size, height: size }}>
      <Layer
        origin={[100, ground]}
        style={{ transform: [{ scale: along(clock, (t) => 1 + move.y(t) / 60) }] }}
      >
        <Ellipse cx={100} cy={ground} rx={42} ry={5} fill="#000000" opacity={0.15} />
      </Layer>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transformOrigin: origin(100, ground),
            transform: [
              { translateY: along(clock, (t) => unit * move.y(t)) },
              { scaleX: along(clock, (t) => 2 - move.stretch(t)) },
              { scaleY: along(clock, move.stretch) },
            ],
          },
        ]}
      >
        <Layer>
          <Ellipse cx={100} cy={150} rx={37} ry={32} fill={white} stroke={edge} strokeWidth={2.5} />
          <Ellipse cx={76} cy={174} rx={16} ry={11} fill={black} />
          <Ellipse cx={124} cy={174} rx={16} ry={11} fill={black} />
          {scarf && <Scarf />}
        </Layer>
        <View style={[StyleSheet.absoluteFill, { transform: [{ translateY: unit * headY }] }]}>
          <Layer>
            <Head mood={mood} black={black} />
          </Layer>
          <Layer
            origin={[100, 86]}
            style={{ transform: [{ scaleY: along(clock, blink) }] }}
          >
            <Eyes mood={mood} black={black} />
          </Layer>
          {mood === "sad" && (
            <Layer
              style={{
                opacity: along(clock, (t) => Math.min(1, 6 * t, 4 * (1 - t))),
                transform: [{ translateY: along(clock, (t) => unit * 26 * t * t) }],
              }}
            >
              <Path d="M131 102Q137 111 131 114Q125 111 131 102Z" fill="#5cc3ff" />
            </Layer>
          )}
        </View>
        {[-1, 1].map((side) => (
          <Layer
            key={side}
            origin={[100 + side * 36, 140]}
            style={{
              transform: [
                {
                  rotate: turning(
                    clock,
                    (t) => -side * (side < 0 ? move.leftArm : move.rightArm)(t),
                  ),
                },
              ],
            }}
          >
            <Ellipse cx={100 + side * 36} cy={153} rx={9.5} ry={17} fill={black} />
          </Layer>
        ))}
      </Animated.View>
      {mood === "sleepy" && (
        <Layer
          style={{
            opacity: along(clock, (t) => Math.sin(Math.PI * t)),
            transform: [
              { translateX: along(clock, (t) => unit * 12 * t) },
              { translateY: along(clock, (t) => unit * -24 * t) },
            ],
          }}
        >
          <Path d="M158 42H169L158 55H169" {...line} stroke="#8b9be0" strokeWidth={4} />
        </Layer>
      )}
    </View>
  );
}

const origin = (x: number, y: number) => `${(x / canvas) * 100}% ${(y / canvas) * 100}%`;

type LayerProps = {
  /** What it turns and stretches around. */
  origin?: [x: number, y: number];
  style?: Animated.WithAnimatedValue<{ opacity?: number; transform?: object[] }>;
  children: ReactNode;
};

const Layer = ({ origin: around = [100, 100], style, children }: LayerProps) => (
  <Animated.View
    style={[StyleSheet.absoluteFill, { transformOrigin: origin(...around) }, style as object]}
  >
    <Svg width="100%" height="100%" viewBox={`0 0 ${canvas} ${canvas}`}>
      {children}
    </Svg>
  </Animated.View>
);

const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

const mouths: Record<Mood, string> = {
  waving: "M94 106Q100 113 106 106",
  excited: "M91 105H109Q108 119 100 119Q92 119 91 105Z",
  worried: "M91 110Q94 105 97 109Q100 113 103 109Q106 105 109 110",
  sad: "M94 112Q100 105 106 112",
  sleepy: "M97 110A3 3 0 0 0 103 110A3 3 0 0 0 97 110Z",
};

const Head = ({ mood, black }: { mood: Mood; black: string }) => (
  <>
    <Circle cx={58} cy={50} r={16} fill={black} />
    <Circle cx={142} cy={50} r={16} fill={black} />
    <Ellipse cx={100} cy={86} rx={58} ry={46} fill={white} stroke={edge} strokeWidth={2.5} />
    <Circle cx={53} cy={104} r={7} fill={pink} />
    <Circle cx={147} cy={104} r={7} fill={pink} />
    <Ellipse cx={100} cy={97} rx={5.5} ry={3.8} fill="#33364a" />
    <Path
      d={mouths[mood]}
      {...line}
      fill={mood === "excited" ? "#f0577a" : mood === "sleepy" ? "#33364a" : "none"}
      stroke="#33364a"
      strokeWidth={3.2}
    />
  </>
);

/** The patches are the eyes, with a dot of light or closed. */
const Eyes = ({ mood, black }: { mood: Mood; black: string }) =>
  [-1, 1].map((side) => {
    const x = 100 + side * 27;
    const tilt = -side * (mood === "sad" || mood === "worried" ? 38 : 18);
    const closed = { excited: "M-6 2Q0 -7 6 2", sleepy: "M-6 0Q0 6 6 0" }[mood as string];
    return [
      <Ellipse
        key={`patch${side}`}
        cx={x}
        cy={86}
        rx={13}
        ry={16}
        fill={black}
        transform={`rotate(${tilt} ${x} 86)`}
      />,
      closed ? (
        <Path
          key={side}
          d={closed}
          {...line}
          stroke={white}
          strokeWidth={3.5}
          transform={`translate(${x} 86)`}
        />
      ) : (
        <Circle key={side} cx={x - side * 2} cy={82} r={4.6} fill={white} />
      ),
    ];
  });

const Scarf = () => (
  <>
    <Rect x={110} y={134} width={13} height={30} rx={5} fill="#c4203f" />
    <Path d="M68 126Q100 142 132 126V137Q100 152 68 137Z" fill="#ec3b5c" />
  </>
);
