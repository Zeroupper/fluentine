import { createAudioPlayer, type AudioSource } from "expo-audio";

type Track = { source: AudioSource; volume: number; fadeMs: number; startAt?: number };

const cheer: Track = {
  source: require("../../assets/audio/crowd_cheer.mp3"),
  volume: 0.7,
  fadeMs: 3000,
};

/** One is picked each time. `startAt`, in seconds, skips to its best part. */
const music: Track[] = [
  { source: require("../../assets/audio/success_drum_roll.mp3"), volume: 1, fadeMs: 1000 },
];

const stepMs = 100;

function play({ source, volume, fadeMs, startAt = 0 }: Track) {
  const player = createAudioPlayer(source);
  player.volume = 0;
  if (startAt > 0) player.seekTo(startAt);
  player.play();
  const fade = setInterval(() => {
    player.volume = Math.min(volume, player.volume + (volume * stepMs) / fadeMs);
    if (player.volume >= volume) clearInterval(fade);
  }, stepMs);
  return () => {
    clearInterval(fade);
    player.remove();
  };
}

/** Plays until the returned function is called. */
export function celebrate(): () => void {
  const stops = [cheer, music[Math.floor(Math.random() * music.length)]].map(play);
  return () => stops.forEach((stop) => stop());
}
