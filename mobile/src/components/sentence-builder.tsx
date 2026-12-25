import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, View, type ViewInstance } from "react-native";
import { speak } from "../device/speech";
import { Text } from "../ui/text";
import { raised, useTheme } from "../ui/theme";
import { showWord } from "./words";

type Props = {
  tiles: string[];
  /** Indexes into `tiles`, in the order of the sentence. */
  picked: number[];
  /** Without it the tiles are locked. */
  onChange?: (picked: number[]) => void;
};

/** Word tiles to make a sentence from. Tap one to add or remove it, drag it
 * where it belongs, or hold it to translate it. An added one is said. */
export function SentenceBuilder({ tiles, picked, onChange }: Props) {
  const theme = useTheme();
  const sentence = useRef<ViewInstance>(null);
  const placed = useRef(new Map<number, ViewInstance>());

  const without = (tile: number) => picked.filter((p) => p !== tile);

  function drop(tile: number, x: number, y: number) {
    const isUnder = (view: ViewInstance | null | undefined) => {
      const r = view?.getBoundingClientRect();
      return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const rest = without(tile);
    if (!isUnder(sentence.current)) return onChange?.(rest);
    if (!picked.includes(tile)) speak(tiles[tile]);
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
        {picked.map((tile) => (
          <View
            key={tile}
            ref={(view) => {
              if (view) placed.current.set(tile, view);
              else placed.current.delete(tile);
            }}
          >
            <Tile
              text={tiles[tile]}
              locked={!onChange}
              onTap={() => onChange?.(without(tile))}
              onDrop={(x, y) => drop(tile, x, y)}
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
              locked={!onChange}
              onTap={() => {
                if (!onChange) return;
                speak(text);
                onChange([...picked, tile]);
              }}
              onDrop={(x, y) => drop(tile, x, y)}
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
  locked: boolean;
  onTap: () => void;
  onDrop: (x: number, y: number) => void;
};

function Tile({ text, locked, onTap, onDrop }: TileProps) {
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
    // A locked one lets the screen scroll.
    onPanResponderTerminationRequest: () => locked,
    onPanResponderGrant: () => {
      held.current = false;
      hold.current = setTimeout(() => {
        held.current = true;
        letGo();
        showWord(text);
      }, holdMs);
    },
    onPanResponderMove: (_, { dx, dy }) => {
      if (Math.hypot(dx, dy) >= tapDistance) clearTimeout(hold.current);
      if (!locked && !held.current) offset.setValue({ x: dx, y: dy });
    },
    onPanResponderRelease: (_, { dx, dy, moveX, moveY }) => {
      letGo();
      if (locked || held.current) return;
      if (Math.hypot(dx, dy) < tapDistance) onTap();
      else onDrop(moveX, moveY);
    },
    onPanResponderTerminate: letGo,
  });
  return (
    <Animated.View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityState={{ disabled: locked }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={onTap}
      style={{
        ...raised({ edge: theme.line }),
        minHeight: 48,
        justifyContent: "center",
        paddingHorizontal: 14,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: theme.line,
        backgroundColor: theme.card,
        transform: offset.getTranslateTransform(),
      }}
    >
      <Text size={20} weight={800}>{text}</Text>
    </Animated.View>
  );
}
