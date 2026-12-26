import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Circle, Ellipse, Path } from "react-native-svg";
import { headShape, Layer } from "./mascot";

type Value = Animated.AnimatedInterpolation<number>;

type Props = {
  size: number;
  /** Turns around its own axis so far. */
  spin: Value;
  /** From 0, behind its back, to 1, up in the air. */
  fist: Value;
  /** From 0, on its feet, to 1, flying. */
  flight: Value;
  fire: boolean;
};

const maxTurns = 3;
const samples = Array.from({ length: maxTurns * 32 + 1 }, (_, i) => i / 32);

/** How far to the front something is, from -1 to 1, and how far to the right.
 * `at` is where it sits on the panda, in degrees from the middle of its face. */
const front = (turns: number, at: number) => Math.cos(2 * Math.PI * turns + (at * Math.PI) / 180);
const right = (turns: number, at: number) => Math.sin(2 * Math.PI * turns + (at * Math.PI) / 180);

const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const visible = (depth: number) => clamp(8 * depth, 0, 1);

const white = "#ffffff";
const edge = "#dfe5f1";

/** The panda as a superhero, with a cape. It turns like a round thing: its shape
 * stays, and what is on it travels around it. */
export function HeroPanda({ size, spin, fist, flight, fire }: Props) {
  const unit = size / 200;
  const flap = useFlap();
  const black = fire ? "#a8330c" : "#33364a";
  const [cloth, lining] = fire ? ["#e8274b", "#b5143a"] : ["#c9ccd4", "#a3a7b1"];

  const turning = (f: (turns: number) => number) =>
    spin.interpolate({ inputRange: samples, outputRange: samples.map(f) });
  const turningBy = (f: (turns: number) => number) =>
    spin.interpolate({ inputRange: samples, outputRange: samples.map((t) => `${f(t)}deg`) });
  const between = (value: Value, from: number, to: number) =>
    value.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const raised = fist.interpolate({
    inputRange: [0, 0.05],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const lowered = raised.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  /** On the surface of something `radius` wide. */
  const on = (radius: number, at: number) => ({
    opacity: turning((t) => visible(front(t, at) - 0.15)),
    transform: [
      { translateX: turning((t) => unit * radius * right(t, at)) },
      { scaleX: turning((t) => clamp(front(t, at) / front(0, at), 0.05, 1)) },
    ],
  });
  /** Sticks out to the side, `side` being -1 or 1. */
  const beside = (side: number, x: number) => turning((t) => unit * side * x * front(t, 0));

  const cape = (facing: number) => (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: turning((t) => visible(facing * front(t, 0) + 0.1)),
          transformOrigin: "50% 64%",
          transform: [
            { scaleX: turning((t) => facing * (0.6 + 0.4 * Math.abs(front(t, 0)))) },
            { scaleY: between(flight, 1, 1.3) },
          ],
        },
      ]}
    >
      <Layer
        origin={[100, 88]}
        style={{
          transform: [
            { translateY: unit * 40 },
            { rotate: flap.interpolate({ inputRange: [-1, 1], outputRange: ["-4deg", "4deg"] }) },
            { scaleX: flap.interpolate({ inputRange: [-1, 1], outputRange: [0.95, 1.06] }) },
          ],
        }}
      >
        <Path
          d="M72 82Q100 92 128 82Q150 96 162 122Q168 136 184 140Q170 156 146 150Q124 144 104 152Q78 160 48 146Q60 118 72 82Z"
          fill={facing > 0 ? lining : cloth}
        />
        <Path
          d="M124 96Q138 116 146 138M106 100Q112 122 112 140M86 98Q82 122 74 142"
          fill="none"
          stroke={facing > 0 ? cloth : lining}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.5}
        />
      </Layer>
    </Animated.View>
  );

  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      {cape(1)}
      {/* Comes up from behind the head, where the arm on the hip was. */}
      <Layer
        origin={[100, 134]}
        style={{
          opacity: raised,
          transform: [
            { translateX: beside(-1, 26) },
            { translateY: between(fist, unit * 50, 0) },
            { rotate: turningBy((t) => -27 * front(t, 0)) },
          ],
        }}
      >
        <Path d="M86 134Q82 90 86 44H114Q118 90 114 134Z" fill={black} />
        <Ellipse cx={100} cy={38} rx={19} ry={18} fill={black} />
      </Layer>
      {[-1, 1].map((side) => (
        <Layer
          key={`foot${side}`}
          origin={[100, 170]}
          style={{
            transform: [
              { translateX: beside(side, 17) },
              { translateY: between(flight, 0, unit * (side < 0 ? 4 : -4)) },
              { scaleX: between(flight, 1, 0.78) },
              { scaleY: between(flight, 1, 1.5) },
            ],
          }}
        >
          <Ellipse cx={100} cy={175} rx={16} ry={10} fill={black} />
        </Layer>
      ))}
      <Layer>
        <Ellipse cx={100} cy={148} rx={35} ry={31} fill={white} stroke={edge} strokeWidth={2.5} />
      </Layer>
      <Layer style={on(30, 180)}>
        <Circle cx={100} cy={166} r={8} fill={white} stroke={edge} strokeWidth={2.5} />
      </Layer>
      {[-1, 1].map((side) => (
        <Layer
          key={`hip${side}`}
          origin={[100, 146]}
          style={{
            // The body hides it on the far side.
            opacity: side < 0 ? lowered : turning((t) => visible(front(t, side * 90) + 0.4)),
            transform: [
              { translateX: beside(side, 36) },
              { rotate: turningBy((t) => side * -24 * front(t, 0)) },
            ],
          }}
        >
          <Ellipse cx={100} cy={147} rx={10.5} ry={17} fill={black} />
        </Layer>
      ))}
      {cape(-1)}
      <Layer>
        <Path d="M69 125Q100 142 131 125L133 135Q100 153 67 135Z" fill={cloth} />
      </Layer>
      <View style={[StyleSheet.absoluteFill, styles.head]}>
        {[-1, 1].map((side) => (
          <Layer key={`ear${side}`} style={{ transform: [{ translateX: beside(side, 45) }] }}>
            <Circle cx={100} cy={45} r={20} fill={black} />
          </Layer>
        ))}
        <Layer>
          <Path d={headShape} fill={white} stroke={edge} strokeWidth={2.5} />
        </Layer>
        {/* It looks up to where it flies. */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateY: between(flight, 0, unit * -9) }] },
          ]}
        >
          {[-1, 1].map((side) => (
            <Layer key={`cheek${side}`} style={on(50, side * 66)}>
              <Circle cx={100} cy={109} r={8.5} fill={fire ? "#ffb3c1" : "#d3d6dd"} />
            </Layer>
          ))}
          {!fire &&
            [-1, 1].map((side) => (
              <Layer key={`eye${side}`} style={on(50, side * 33)}>
                <Ellipse
                  cx={100}
                  cy={80}
                  rx={16}
                  ry={20}
                  fill={black}
                  transform={`rotate(${side * -32} 100 80)`}
                />
                <Path
                  d="M-7.5 -5L7 0.5A7.5 7.5 0 0 1 -7.5 -5Z"
                  fill={white}
                  transform={`translate(${100 - side * 2} 79) scale(${-side} 1)`}
                />
              </Layer>
            ))}
          <Layer style={on(50, 0)}>
            <Ellipse cx={100} cy={95} rx={8.5} ry={5.5} fill="#33364a" />
            <Path
              d={fire ? "M87 107Q100 111 114 105Q113 123 101 123Q89 122 87 107Z" : mouth}
              fill={fire ? "#f0577a" : "none"}
              stroke="#33364a"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {fire && <Sunglasses />}
          </Layer>
        </Animated.View>
      </View>
    </View>
  );
}

const mouth = "M90 107Q102 116 111 104";

const styles = StyleSheet.create({
  // On the neck, and out of the way of the arm.
  head: { transformOrigin: "50% 67%", transform: [{ rotate: "11deg" }, { scale: 0.94 }] },
});

const Sunglasses = () => (
  <>
    <Path
      d="M44 66Q100 60 156 66L154 74Q150 98 128 98Q108 98 104 78Q100 74 96 78Q92 98 72 98Q50 98 46 74Z"
      fill="#3a1408"
    />
    <Path d="M58 72L72 71L62 90Q56 84 55 76Z" fill="#ffffff" opacity={0.85} />
    <Path d="M114 72L128 71L118 90Q112 84 111 76Z" fill="#ffffff" opacity={0.85} />
  </>
);

/** Swings between -1 and 1, for as long as it is there. */
function useFlap() {
  const [flap] = useState(() => new Animated.Value(-1));
  useEffect(() => {
    const swing = (toValue: number) =>
      Animated.timing(flap, {
        toValue,
        duration: 260,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([swing(1), swing(-1)]));
    loop.start();
    return () => loop.stop();
  }, [flap]);
  return flap;
}
