import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import LottieView from "lottie-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Thunderstorm } from "../components/thunderstorm";
import { celebrate } from "../device/celebration";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Text } from "../ui/text";

/** Shown after the first exercise of the day. */
export default function Streak() {
  const streak = Math.max(
    1,
    useApp((s) => s.stats.streak),
  );
  const insets = useSafeAreaInsets();
  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    return celebrate();
  }, []);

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
          {/* The rocket takes off in front of the fire. */}
          <View style={{ width: 210, height: 210, alignItems: "center" }}>
            <LottieView
              source={require("../../assets/animations/fire.json")}
              autoPlay
              style={{ width: 190, height: 190, position: "absolute", bottom: 80 }}
            />
            <LottieView
              source={require("../../assets/animations/rocket.json")}
              autoPlay
              style={{ width: 210, height: 210 }}
            />
          </View>
          <Rollover to={streak} />
          <Text variant="heading" color="#ffffff" center>
            {streak === 1 ? tr("day streak started!") : tr("day streak!")}
          </Text>
          <FadeIn delay={1400}>
            <Text color="#ffe0b2" center>
              {streak === 1
                ? tr("Nice start. Come back tomorrow! 💪")
                : tr("Done for today. Keep it up! 💪")}
            </Text>
          </FadeIn>
        </View>
        <FadeIn delay={1900}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={{ borderRadius: 16, padding: 18, backgroundColor: "#ffffff" }}
          >
            <Text variant="label" color="#e64a19" center>
              {tr("Continue")}
            </Text>
          </Pressable>
        </FadeIn>
      </View>
      <Flash />
    </View>
  );
}

/** Runs from 0 to 1, once. */
function useRun(duration: number, delay = 0) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(value, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [value, duration, delay]);
  return value;
}

/** Lightning strikes the screen into place. */
function Flash() {
  const run = useRun(600);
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
  const opacity = useRun(400, delay);
  return <Animated.View style={{ alignSelf: "stretch", opacity }}>{children}</Animated.View>;
}

const digitHeight = 100;

/** Yesterday's number gives way to today's, like an odometer. */
function Rollover({ to }: { to: number }) {
  const run = useRun(700, 750);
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
      fontWeight: "900",
      textAlign: "center",
      color: "#ffffff",
      opacity: props.opacity,
    }}
  >
    {props.value}
  </Animated.Text>
);
