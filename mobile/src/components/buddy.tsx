import * as Haptics from "expo-haptics";
import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { dayOf } from "../core/days";
import { daysAway, moodOf, scarfWords, type Mood } from "../core/mascot";
import type { Stats } from "../core/stats";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { useTheme } from "../ui/theme";
import { Mascot } from "./mascot";
import { Words } from "./words";

function words(mood: Mood, { activeDays, streak }: Stats, now: number): string {
  const away = daysAway(activeDays, now);
  switch (mood) {
    case "waving":
      return activeDays.length === 0
        ? tr("Hi! I’m your study buddy. Shall we start?")
        : tr("Ready for day {0}?", streak + 1);
    case "excited":
      return streak > 1
        ? tr("{0} days in a row! I’m so proud of you!", streak)
        : tr("You did it! I knew you would.");
    case "worried":
      return tr("The day is almost over. One quick round?");
    case "sad":
      return away === 1
        ? tr("I missed you yesterday…")
        : tr("{0} days without you. I missed you!", away);
    case "sleepy":
      return activeDays.includes(dayOf(now))
        ? tr("Good night! See you tomorrow.")
        : tr("Still up? One round, then bed.");
  }
}

const size = 144;
const pettedMs = 3000;

/** The mascot, standing on the card below. Petting it cheers it up. `news`
 * is about that card, and replaces its everyday greeting. */
export function Buddy({ news }: { news?: string }) {
  const { card } = useTheme();
  const stats = useApp((s) => s.stats);
  const playing = useIsFocused();
  const [pets, setPets] = useState(0);
  useEffect(() => {
    if (pets === 0) return;
    const timer = setTimeout(() => setPets(0), pettedMs);
    return () => clearTimeout(timer);
  }, [pets]);

  const now = Date.now();
  const mood = moodOf(stats, now);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: -31, zIndex: 1 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr("Study buddy")}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setPets(pets + 1);
        }}
      >
        <Mascot
          pose={pets > 0 ? "excited" : news ? "pointing" : mood}
          scarf={stats.learned >= scarfWords}
          size={size}
          playing={playing}
        />
      </Pressable>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", marginBottom: 31 }}>
        <View
          style={{
            width: 16,
            height: 16,
            marginLeft: 6,
            marginRight: -10,
            borderRadius: 3,
            backgroundColor: card,
            transform: [{ rotate: "45deg" }],
          }}
        />
        <View style={{ flexShrink: 1, backgroundColor: card, borderRadius: 22, padding: 14 }}>
          <Words weight={800}>
            {pets > 0 ? tr("Hihi, that tickles!") : news || words(mood, stats, now)}
          </Words>
        </View>
      </View>
    </View>
  );
}
