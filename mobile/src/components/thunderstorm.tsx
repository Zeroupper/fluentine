import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Polyline, Rect, Stop } from "react-native-svg";

const cycleMs = 5000;

/** When in the cycle lightning strikes, and how bright it is. Real lightning
 * stutters: a leader, then the main stroke. */
type Strike = [at: number, power: number];
const first: Strike[] = [
  [0.02, 0.55],
  [0.11, 1],
  [0.6, 0.85],
];
const second: Strike[] = [
  [0.07, 0.3],
  [0.54, 0.45],
];

/** Bright at once, then gone quickly. */
function flashes(clock: Animated.Value, strikes: Strike[]) {
  const frames = strikes.flatMap(([at, power]) => [
    [at - 0.001, 0],
    [at, power],
    [at + 0.015, power / 2],
    [at + 0.035, 0],
  ]);
  return clock.interpolate({
    inputRange: [0, ...frames.map(([at]) => at), 1],
    outputRange: [0, ...frames.map(([, power]) => power), 0],
  });
}

/** Points in percent of the screen. */
const bolts = [
  {
    trunk: "62,-2 58,5 64,13 57,21 60,29 52,37 55,46 48,54 50,62",
    fork: "60,29 66,35 69,41 75,47 77,53",
  },
  {
    trunk: "31,-2 36,6 30,14 35,22 41,30 37,38 43,46 40,55 46,62",
    fork: "35,22 29,28 27,34 21,40 20,46",
  },
];

/** A dark sky torn open by lightning every few seconds. */
export function Thunderstorm() {
  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(clock, {
        toValue: 1,
        duration: cycleMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [clock]);

  return (
    <>
      <Sky colors={["#0b0b14", "#1e2338", "#0a0a10"]} />
      {[first, second].map((strikes, i) => (
        <Animated.View
          key={i}
          style={[StyleSheet.absoluteFill, { opacity: flashes(clock, strikes) }]}
        >
          <Sky colors={["#bfd4ff99", "#6e86c833", "#00000000"]} />
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
            <Bolt points={bolts[i].trunk} width={0.8} />
            <Bolt points={bolts[i].fork} width={0.4} />
          </Svg>
        </Animated.View>
      ))}
    </>
  );
}

const Bolt = ({ points, width }: { points: string; width: number }) => (
  <>
    <Polyline points={points} fill="none" stroke="#9fc0ff66" strokeWidth={width * 4} />
    <Polyline points={points} fill="none" stroke="#ffffff" strokeWidth={width} />
  </>
);

/** From top to bottom. */
const Sky = ({ colors }: { colors: [string, string, string] }) => (
  <Svg style={StyleSheet.absoluteFill}>
    <Defs>
      <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        {colors.map((color, i) => (
          <Stop
            key={i}
            offset={i / 2}
            stopColor={color.slice(0, 7)}
            stopOpacity={parseInt(color.slice(7) || "ff", 16) / 255}
          />
        ))}
      </LinearGradient>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#sky)" />
  </Svg>
);
