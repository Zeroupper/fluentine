import { useContext, useState } from "react";
import { Pressable as NativePressable, type PressableProps } from "react-native";
import { showTouchedWord, touchedWord } from "../state/shown-word";
import { HeldBy } from "./text";

/** Anything to tap that has text on it: holding a word on it translates it. */
export function Pressable({ disabled, ...props }: PressableProps) {
  const heldBy = useContext(HeldBy);
  const [onWord, setOnWord] = useState(false);
  return (
    <HeldBy value={heldBy === "text" && !disabled ? "button" : heldBy}>
      <NativePressable
        disabled={disabled}
        onTouchStart={() => setOnWord(touchedWord() !== "")}
        // It cancels the tap, so beside a word there is none.
        onLongPress={onWord ? showTouchedWord : undefined}
        {...props}
      />
    </HeldBy>
  );
}
