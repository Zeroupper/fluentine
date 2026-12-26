import { useEffect, useState, type ReactNode, useLayoutEffect } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import type { Mood } from "../core/mascot";
import { useTheme } from "../ui/theme";

/** `flat` is knocked out, lying on its side; `pointing` is at what it stands on;
 * `heroic` has a fist in the air, and so has `blazing`, which is on fire. */
export type Pose = Mood | "pointing" | "falling" | "flat" | "clapping" | "heroic" | "blazing";

/** Before the fire, without colour. */
const cold: Pose[] = ["falling", "flat", "heroic"];
const withFist: Pose[] = ["heroic", "blazing"];

/** Everything is drawn on a square of this size. */
const canvas = 200;
const cycleMs = 4000;
const ground = 185;

const white = "#ffffff";
const edge = "#dfe5f1";
const pink = "#ffb3c1";
const pale = "#d3d6dd";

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
  /** Degrees up from hanging; below zero, in front of the chest. On its side
   * these turn the arm and the leg. */
  leftArm: Motion;
  rightArm: Motion;
};

const hanging: Motion = () => 10;

const clap: Motion = (t) => -35 - 52 * Math.cos(2 * Math.PI * 10 * t);
const still: Motion = () => 0;
/** Swings down from where it was, a bit too far, and settles. */
const flop =
  (from: number): Motion =>
  (t) =>
    from * Math.exp(-35 * t) * Math.cos(45 * t);

const fistUp = 155;
/** Shoots up from hanging, a bit too far. */
const raise: Motion = (t) => {
  const p = Math.max(0, t - 0.035) * 36;
  return fistUp - (fistUp - 10) * Math.exp(-2.6 * p) * Math.cos(2.4 * p);
};

const moves: Record<Pose, Moves> = {
  waving: {
    y: still,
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
    y: still,
    stretch: wave(4, 0.012, 1),
    leftArm: wave(8, 4, -75),
    rightArm: wave(8, -4, -75),
  },
  sad: { y: still, stretch: wave(1, 0.015, 0.98), leftArm: hanging, rightArm: hanging },
  sleepy: { y: still, stretch: wave(1, 0.025, 0.98), leftArm: hanging, rightArm: hanging },
  pointing: {
    y: still,
    stretch: wave(1, 0.015, 1),
    leftArm: hanging,
    rightArm: wave(4, 9, 48),
  },
  falling: {
    y: still,
    stretch: () => 1,
    leftArm: wave(16, 15, -145),
    rightArm: wave(16, -15, -140),
  },
  flat: { y: still, stretch: () => 1, leftArm: flop(-145), rightArm: flop(-140) },
  clapping: {
    y: (t) => -5 * Math.abs(Math.sin(2 * Math.PI * 5 * t)),
    stretch: wave(10, 0.02, 1),
    leftArm: clap,
    rightArm: clap,
  },
  heroic: { y: still, stretch: () => 1, leftArm: raise, rightArm: () => 35 },
  blazing: {
    y: (t) => -3 * Math.abs(Math.sin(2 * Math.PI * 4 * t)),
    stretch: wave(8, 0.015, 1),
    leftArm: wave(4, 4, fistUp),
    rightArm: wave(4, 6, 40),
  },
};

const samples = Array.from({ length: 121 }, (_, i) => i / 120);

/** The native side only knows straight lines, so a motion becomes many short
 * ones. */
const along = (clock: Animated.Value, motion: Motion) =>
  clock.interpolate({ inputRange: samples, outputRange: samples.map(motion) });
const turning = (clock: Animated.Value, motion: Motion) =>
  clock.interpolate({ inputRange: samples, outputRange: samples.map((t) => `${motion(t)}deg`) });

function useClock(pose: Pose, playing: boolean) {
  const [clock] = useState(() => new Animated.Value(0));
  // Before it is drawn, or a new pose flashes where the last one stopped.
  useLayoutEffect(() => {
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
      if (stopped) return;
      // The end of a motion is where it comes to rest.
      if (reduced) clock.setValue(1);
      else loop.start();
    });
    return () => {
      stopped = true;
      loop.stop();
    };
  }, [clock, pose, playing]);
  return clock;
}

type Props = {
  pose: Pose;
  scarf: boolean;
  size: number;
  playing: boolean;
};

/** A little panda, drawn in layers that each move on their own. */
export function Mascot({ pose, scarf, size, playing }: Props) {
  const clock = useClock(pose, playing);
  const sideways = pose === "falling" || pose === "flat";
  // The black parts must stand out from a dark screen too.
  const night = useTheme().dark && !cold.includes(pose) ? "#4a5070" : "#33364a";
  const black = pose === "blazing" ? "#a8330c" : night;
  const move = moves[pose];
  const fist = withFist.includes(pose);
  const unit = size / canvas;
  const headY = pose === "sad" || pose === "pointing" ? 6 : 0;
  // Close enough for the paws to meet.
  const shoulder = pose === "clapping" ? 28 : 36;
  return (
    // Its turning layers reach far outside it and would catch taps meant for others.
    <View pointerEvents="none" style={{ width: size, height: size }}>
      {!sideways && (
        <Layer
          origin={[100, ground]}
          style={{ transform: [{ scale: along(clock, (t) => 1 + move.y(t) / 60) }] }}
        >
          <Ellipse cx={100} cy={ground} rx={42} ry={5} fill="#000000" opacity={0.15} />
        </Layer>
      )}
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
        {sideways ? (
          // Draped over an edge: the other arm and leg are behind it. Lowered to
          // where the feet are when it sits, so both rest on the same line.
          <View style={[StyleSheet.absoluteFill, { transform: [{ translateY: unit * 36 }] }]}>
            <Layer>
              <SideBody pose={pose} black={black} scarf={scarf} />
            </Layer>
            <Layer
              origin={[94, 120]}
              style={{ transform: [{ rotate: turning(clock, move.leftArm) }] }}
            >
              <Ellipse
                cx={92}
                cy={140}
                rx={12}
                ry={21}
                fill={black}
                transform="rotate(-8 92 140)"
              />
            </Layer>
            <Layer
              origin={[160, 116]}
              style={{ transform: [{ rotate: turning(clock, move.rightArm) }] }}
            >
              <SideLeg black={black} />
            </Layer>
          </View>
        ) : (
          <>
            <Layer>
              <Ellipse
                cx={100}
                cy={150}
                rx={37}
                ry={32}
                fill={white}
                stroke={edge}
                strokeWidth={2.5}
              />
              <Ellipse cx={76} cy={174} rx={16} ry={11} fill={black} />
              <Ellipse cx={124} cy={174} rx={16} ry={11} fill={black} />
              {scarf && <Scarf faded={cold.includes(pose)} />}
            </Layer>
            <View style={[StyleSheet.absoluteFill, { transform: [{ translateY: unit * headY }] }]}>
              <Layer>
                <Head pose={pose} black={black} />
              </Layer>
              {pose === "blazing" ? (
                <Layer>
                  <Sunglasses />
                </Layer>
              ) : (
                <Layer origin={[100, 86]} style={{ transform: [{ scaleY: along(clock, blink) }] }}>
                  <Eyes pose={pose} black={black} />
                </Layer>
              )}
              {pose === "sad" && (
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
                origin={[100 + side * shoulder, 140]}
                style={{
                  transform: [
                    {
                      rotate: turning(
                        clock,
                        (t) =>
                          -side * (side < 0 ? move.leftArm : move.rightArm)(t) -
                          (side < 0 && fist ? 180 : 0),
                      ),
                    },
                    // As short as the other arm until it is up.
                    {
                      scaleY:
                        side < 0 && fist
                          ? along(clock, (t) => 0.3 + (0.7 * move.leftArm(t)) / fistUp)
                          : 1,
                    },
                  ],
                }}
              >
                {side < 0 && fist ? (
                  <Fist color={black} />
                ) : (
                  <Ellipse cx={100 + side * shoulder} cy={153} rx={9.5} ry={17} fill={black} />
                )}
              </Layer>
            ))}
          </>
        )}
      </Animated.View>
      {pose === "sleepy" && (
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

const mouths: Record<Pose, string> = {
  waving: "M94 106Q100 113 106 106",
  excited: "M91 105H109Q108 119 100 119Q92 119 91 105Z",
  worried: "M91 110Q94 105 97 109Q100 113 103 109Q106 105 109 110",
  sad: "M94 112Q100 105 106 112",
  sleepy: "M97 110A3 3 0 0 0 103 110A3 3 0 0 0 97 110Z",
  pointing: "M94 106Q100 113 106 106",
  heroic: "M91 105Q100 116 109 105",
  falling: "M92 113A8 9 0 0 0 108 113A8 9 0 0 0 92 113Z",
  flat: "M91 110Q94 105 97 109Q100 113 103 109Q106 105 109 110",
  clapping: "M91 105H109Q108 119 100 119Q92 119 91 105Z",
  blazing: "M88 107H112Q110 122 100 122Q90 122 88 107Z",
};
const open: Pose[] = ["excited", "falling", "clapping", "blazing"];

const SideBody = ({ pose, black, scarf }: { pose: Pose; black: string; scarf: boolean }) => (
  <>
    <Circle cx={180} cy={108} r={9} fill={white} stroke={edge} strokeWidth={2.5} />
    <Ellipse cx={132} cy={116} rx={50} ry={29} fill={white} stroke={edge} strokeWidth={2.5} />
    {scarf && <Path d="M92 92Q106 118 90 142L104 144Q122 118 106 90Z" fill="#9a9ea8" />}
    <G transform="translate(58 106) rotate(-40) scale(0.8) translate(-100 -86)">
      <Head pose={pose} black={black} />
      <Eyes pose={pose} black={black} />
    </G>
  </>
);

const SideLeg = ({ black }: { black: string }) => (
  <G transform="rotate(8 160 137)">
    <Ellipse cx={160} cy={137} rx={17} ry={24} fill={black} />
    <Ellipse cx={162} cy={149} rx={7} ry={6} fill={pale} />
    <Circle cx={154} cy={156} r={2.4} fill={pale} />
    <Circle cx={161} cy={158} r={2.4} fill={pale} />
    <Circle cx={168} cy={156} r={2.4} fill={pale} />
  </G>
);

const Head = ({ pose, black }: { pose: Pose; black: string }) => {
  const cheek = cold.includes(pose) ? pale : pink;
  const tongue = pose === "falling" ? "#8a8e98" : "#f0577a";
  return (
    <>
      <Circle cx={58} cy={50} r={16} fill={black} />
      <Circle cx={142} cy={50} r={16} fill={black} />
      <Ellipse cx={100} cy={86} rx={58} ry={46} fill={white} stroke={edge} strokeWidth={2.5} />
      <Circle cx={53} cy={104} r={7} fill={cheek} />
      <Circle cx={147} cy={104} r={7} fill={cheek} />
      <Ellipse cx={100} cy={97} rx={5.5} ry={3.8} fill="#33364a" />
      <Path
        d={mouths[pose]}
        {...line}
        fill={open.includes(pose) ? tongue : pose === "sleepy" ? "#33364a" : "none"}
        stroke="#33364a"
        strokeWidth={3.2}
      />
    </>
  );
};

/** The patches are the eyes, with a dot of light or closed. */
const Eyes = ({ pose, black }: { pose: Pose; black: string }) =>
  [-1, 1].map((side) => {
    const x = 100 + side * 27;
    const tilt = -side * (pose === "sad" || pose === "worried" ? 38 : 18);
    const closed = {
      excited: "M-6 2Q0 -7 6 2",
      clapping: "M-6 2Q0 -7 6 2",
      sleepy: "M-6 0Q0 6 6 0",
      flat: "M-6 0Q0 6 6 0",
    }[pose as string];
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
        <Circle
          key={side}
          cx={pose === "pointing" ? x + 4 : x - side * 2}
          cy={pose === "pointing" ? 91 : 82}
          r={4.6}
          fill={white}
        />
      ),
    ];
  });

/** Drawn upwards, as it would hang out of the canvas. */
const Fist = ({ color }: { color: string }) => (
  <>
    <Path d="M53 140Q50 90 55 62H73Q78 90 75 140A11 11 0 0 1 53 140Z" fill={color} />
    <Circle cx={64} cy={56} r={16} fill={color} />
  </>
);

const Sunglasses = () => (
  <>
    <Path
      d="M44 72Q100 66 156 72L154 80Q150 104 128 104Q108 104 104 84Q100 80 96 84Q92 104 72 104Q50 104 46 80Z"
      fill="#3a1408"
    />
    <Path d="M58 78L72 77L62 96Q56 90 55 82Z" fill="#ffffff" opacity={0.85} />
    <Path d="M114 78L128 77L118 96Q112 90 111 82Z" fill="#ffffff" opacity={0.85} />
  </>
);

const Scarf = ({ faded }: { faded: boolean }) => (
  <>
    <Rect x={110} y={134} width={13} height={30} rx={5} fill={faded ? "#858993" : "#c4203f"} />
    <Path d="M68 126Q100 142 132 126V137Q100 152 68 137Z" fill={faded ? "#9a9ea8" : "#ec3b5c"} />
  </>
);
