import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";

const cycleMs = 6000;

/** From top to bottom. */
const dusk = ["#2a2f66", "#5b4a8f", "#c98bb0"];

const someStars = () =>
  Array.from({ length: 28 }, () => ({
    x: `${100 * Math.random()}%`,
    y: `${60 * Math.random()}%`,
    r: 0.8 + 1.4 * Math.random(),
  }));

/** One half glows while the other half dims. */
const halves = [
  { stars: someStars(), glow: [1, 0.2, 1] },
  { stars: someStars(), glow: [0.2, 1, 0.2] },
];

/** A calm evening sky with twinkling stars. */
export function StarrySky() {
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
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
            {dusk.map((color, i) => (
              <Stop key={color} offset={i / 2} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dusk)" />
      </Svg>
      {halves.map(({ stars, glow }, i) => (
        <Animated.View
          key={i}
          style={[
            StyleSheet.absoluteFill,
            { opacity: clock.interpolate({ inputRange: [0, 0.5, 1], outputRange: glow }) },
          ]}
        >
          <Svg style={StyleSheet.absoluteFill}>
            {stars.map(({ x, y, r }) => (
              <Circle key={x} cx={x} cy={y} r={r} fill="#ffffff" />
            ))}
          </Svg>
        </Animated.View>
      ))}
    </>
  );
}
