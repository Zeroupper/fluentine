import { createAudioPlayer, type AudioPlayer } from "expo-audio";

const sources = {
  correct: require("../../assets/audio/correct.mp3"),
  wrong: require("../../assets/audio/wrong.mp3"),
};
const players: Partial<Record<keyof typeof sources, AudioPlayer>> = {};

/** `correct` is confirmation_001 of Interface Sounds by Kenney (CC0). */
export function playVerdict(right: boolean) {
  const sound = right ? "correct" : "wrong";
  const player = (players[sound] ??= createAudioPlayer(sources[sound]));
  player.seekTo(0);
  player.play();
}
