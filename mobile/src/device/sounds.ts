import { createAudioPlayer, type AudioPlayer } from "expo-audio";

const correct: number[] = [
  require("../../assets/audio/correct1.mp3"),
  require("../../assets/audio/correct2.mp3"),
  require("../../assets/audio/correct3.mp3"),
  require("../../assets/audio/correct4.mp3"),
  require("../../assets/audio/correct5.mp3"),
  require("../../assets/audio/correct6.mp3"),
];
const wrong: number = require("../../assets/audio/wrong.mp3");

const players = new Map<number, AudioPlayer>();
let last: number | undefined;

function play(sound: number) {
  const player = players.get(sound) ?? createAudioPlayer(sound);
  players.set(sound, player);
  player.seekTo(0);
  player.play();
}

/** A bright sound for a right answer, never the same twice in a row, and a low
 * one for a wrong one. */
export function playVerdict(right: boolean) {
  if (!right) return play(wrong);
  const others = correct.filter((sound) => sound !== last);
  last = others[Math.floor(Math.random() * others.length)];
  play(last);
}
