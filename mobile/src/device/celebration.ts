import { createAudioPlayer } from "expo-audio";

/** Mixed to the times of the streak screen by tool/streak-sound/mix.sh. */
const day = require("../../assets/audio/streak.mp3");
/** The same with a cheering crowd. */
const week = require("../../assets/audio/streak_week.mp3");

/** Plays until the returned function is called. */
export function celebrate(fullWeek: boolean): () => void {
  const player = createAudioPlayer(fullWeek ? week : day);
  player.play();
  return () => player.remove();
}
