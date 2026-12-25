import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, View, type ViewInstance } from "react-native";
import { differences, sentenceTiles } from "../core/task";
import { speak } from "../device/speech";
import { Row } from "../ui/card";
import { SpeakButton } from "../ui/icon";
import { Text } from "../ui/text";
import { raised, useTheme } from "../ui/theme";
import { showWord, Words } from "./words";

type Props = {
  tiles: string[];
  /** Indexes into `tiles`, in the order of the sentence. */
  picked: number[];
  /** Without it the tiles are locked. */
  onChange?: (picked: number[]) => void;
  /** The right words in order, once the sentence was wrong: marks the mistakes. */
  answer?: string[];
};

/** Word tiles to make a sentence from. Tap one to add or remove it, or hold it to
 * translate it. An added one is said, and can be dragged where it belongs. */
export function SentenceBuilder({ tiles, picked, onChange, answer }: Props) {
  const theme = useTheme();
  const sentence = useRef<ViewInstance>(null);
  const placed = useRef(new Map<number, ViewInstance>());

  const without = (tile: number) => picked.filter((p) => p !== tile);

  const built = picked.map((i) => tiles[i]);
  const extra = answer && differences(built, answer).extra;
  // Right words that were left among the others, as often as they are needed.
  const left = answer?.map((word) => word.toLowerCase()) ?? [];
  const take = (word: string) => {
    const at = left.indexOf(word.toLowerCase());
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  };
  built.forEach(take);
  const missed = new Set([...tiles.keys()].filter((i) => !picked.includes(i) && take(tiles[i])));

  function drop(tile: number, x: number, y: number) {
    const isUnder = (view: ViewInstance | null | undefined) => {
      const r = view?.getBoundingClientRect();
      return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const rest = without(tile);
    if (!isUnder(sentence.current)) return onChange?.(rest);
    const onto = picked.findIndex((p) => p !== tile && isUnder(placed.current.get(p)));
    // Taking the index of the tile it lands on puts it after that one when
    // moving forward, and before it otherwise.
    rest.splice(onto < 0 ? rest.length : onto, 0, tile);
    onChange?.(rest);
  }

  return (
    <View style={{ gap: 16 }}>
      <View
        ref={sentence}
        style={{
          minHeight: 120,
          padding: 8,
          borderWidth: 2,
          borderColor: theme.line,
          borderRadius: 18,
          flexDirection: "row",
          flexWrap: "wrap",
          alignContent: "flex-start",
          gap: 8,
        }}
      >
        {picked.map((tile, place) => (
          <View
            key={tile}
            ref={(view) => {
              if (view) placed.current.set(tile, view);
              else placed.current.delete(tile);
            }}
          >
            <Tile
              text={tiles[tile]}
              mark={extra?.has(place) ? "extra" : undefined}
              locked={!onChange}
              onTap={() => onChange?.(without(tile))}
              onDrop={onChange && ((x, y) => drop(tile, x, y))}
            />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
        {tiles.map((text, tile) => (
          // A used tile keeps its place, so that the others do not jump.
          <View
            key={tile}
            style={{ opacity: picked.includes(tile) ? 0 : 1 }}
            pointerEvents={picked.includes(tile) ? "none" : "auto"}
          >
            <Tile
              text={text}
              mark={missed.has(tile) ? "missed" : undefined}
              locked={!onChange}
              onTap={() => {
                if (!onChange) return;
                speak(text);
                onChange([...picked, tile]);
              }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const tapDistance = 8;
const holdMs = 500;

type TileProps = {
  text: string;
  /** `missed` should have been used, `extra` should not be where it is. */
  mark?: "missed" | "extra";
  locked: boolean;
  onTap: () => void;
  /** Without it the tile can't be dragged, and a swipe on it scrolls. */
  onDrop?: (x: number, y: number) => void;
};

function Tile({ text, mark, locked, onTap, onDrop }: TileProps) {
  const theme = useTheme();
  const [offset] = useState(() => new Animated.ValueXY());
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(false);
  const letGo = () => {
    clearTimeout(hold.current);
    offset.setValue({ x: 0, y: 0 });
  };
  useEffect(() => () => clearTimeout(hold.current), []);
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => !onDrop,
    onShouldBlockNativeResponder: () => !!onDrop,
    onPanResponderGrant: () => {
      held.current = false;
      hold.current = setTimeout(() => {
        held.current = true;
        letGo();
        showWord({ tokens: [text], index: 0 });
      }, holdMs);
    },
    onPanResponderMove: (_, { dx, dy }) => {
      if (Math.hypot(dx, dy) >= tapDistance) clearTimeout(hold.current);
      if (onDrop && !held.current) offset.setValue({ x: dx, y: dy });
    },
    onPanResponderRelease: (_, { dx, dy, moveX, moveY }) => {
      letGo();
      if (locked || held.current) return;
      if (Math.hypot(dx, dy) < tapDistance) onTap();
      else onDrop?.(moveX, moveY);
    },
    onPanResponderTerminate: letGo,
  });
  const red = mark === "missed" ? theme.verdicts.wrong : undefined;
  return (
    <Animated.View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityState={{ disabled: locked }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={onTap}
      style={{
        ...raised({ edge: red ? theme.hues.coral : theme.line }),
        opacity: mark === "extra" ? 0.5 : 1,
        minHeight: 48,
        justifyContent: "center",
        paddingHorizontal: 14,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: red ? theme.hues.coral : theme.line,
        backgroundColor: red?.background ?? theme.card,
        transform: offset.getTranslateTransform(),
      }}
    >
      <Text
        size={20}
        weight={800}
        color={red?.text}
        style={mark === "extra" && { textDecorationLine: "line-through" }}
      >
        {text}
      </Text>
    </Animated.View>
  );
}

/** The right sentence, with the words that were missing or elsewhere in red, and a
 * button that says it. */
export function Correction({ sentence, built }: { sentence: string; built: string[] }) {
  const { hues } = useTheme();
  // A mark that stands alone, as in "Bonjour !", stays with its word.
  const words = sentence.split(/\s+(?![.,!?;:"]+(?:\s|$))/);
  const { missed } = differences(built, sentenceTiles(sentence));
  return (
    <Row gap={4}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, flexShrink: 1 }}>
        {words.map((word, i) => (
          <Words
            key={i}
            variant="heading"
            onLongPress={() => showWord({ tokens: words.map((w) => `${w} `), index: i })}
            color={missed.has(i) ? "#ffffff" : undefined}
            style={
              missed.has(i) && {
                backgroundColor: hues.coral,
                borderRadius: 8,
                overflow: "hidden",
                paddingHorizontal: 6,
              }
            }
          >
            {word}
          </Words>
        ))}
      </View>
      <SpeakButton text={sentence} />
    </Row>
  );
}
