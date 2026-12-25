import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

const colors = ["#ffc52e", "#ff5d73", "#38b6ff", "#3ddc97", "#b388ff", "#ffffff"];
const burstMs = 2600;
const gravity = 900;

const samples = Array.from({ length: 25 }, (_, i) => i / 24);

const between = (low: number, high: number) => low + (high - low) * Math.random();

/** Thrown upwards like a fan. */
const pieces = Array.from({ length: 50 }, (_, i) => {
  const angle = Math.PI * between(0.1, 0.9);
  const speed = between(250, 850);
  return {
    color: colors[i % colors.length],
    round: i % 3 === 0,
    x: Math.cos(angle) * speed * 0.6,
    y: samples.map((t) => -Math.sin(angle) * speed * t + gravity * t * t),
    turns: `${between(-900, 900)}deg`,
  };
});

/** Bursts from the bottom of its parent: once, or again and again. */
export function Confetti({ thrown, forever }: { thrown: boolean; forever: boolean }) {
  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!thrown) return;
    const burst = Animated.timing(clock, {
      toValue: 1,
      duration: burstMs,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    const show = Animated.loop(burst, { iterations: forever ? -1 : 1 });
    show.start();
    return () => show.stop();
  }, [clock, thrown, forever]);

  const opacity = clock.interpolate({
    inputRange: [0, 0.01, 0.7, 1],
    outputRange: [0, 1, 1, 0],
  });
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "flex-end" }]}
    >
      {pieces.map(({ color, round, x, y, turns }, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            width: round ? 10 : 8,
            height: round ? 10 : 15,
            borderRadius: round ? 5 : 2,
            backgroundColor: color,
            opacity,
            transform: [
              { translateX: clock.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
              { translateY: clock.interpolate({ inputRange: samples, outputRange: y }) },
              { rotate: clock.interpolate({ inputRange: [0, 1], outputRange: ["0deg", turns] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
