#!/usr/bin/env bash
# Mixes the sound of the streak screen: `bash tool/streak-sound/mix.sh`.
# The times follow `beat` in src/app/streak.tsx. The sounds were generated with AI.
set -euo pipefail
cd "$(dirname "$0")"

# name, start in ms, volume, length in ms
sounds=(
  "fall 130 0.45 750"
  "splat 850 1 1000"
  "rise 1340 0.4 1000"
  "cape 1470 0.5 800"
  "launch 2050 0.7 1200"
  "boom 3040 0.9 2500"
  "fire 3150 0.22 5000"
  "land 3790 0.6 700"
  "stamp 4690 1.3 1500"
)

mix() {
  local out=$1 inputs=() filters="" labels="" i=0 name start volume length
  shift
  for sound in "$@"; do
    read -r name start volume length <<<"$sound"
    inputs+=(-i "$name.mp3")
    filters+="[$i]atrim=0:${length}ms,afade=out:st=$((length * 3 / 5))ms:d=$((length * 2 / 5))ms,"
    filters+="volume=$volume,aresample=44100,aformat=channel_layouts=stereo,adelay=$start:all=1[s$i];"
    labels+="[s$i]"
    i=$((i + 1))
  done
  ffmpeg -y -v error "${inputs[@]}" -filter_complex \
    "$filters${labels}amix=inputs=$i:normalize=0:duration=longest,alimiter=limit=0.89:level=0" \
    -b:a 128k "../../assets/audio/$out.mp3"
}

mix streak "${sounds[@]}"
mix streak_week "${sounds[@]}" "cheer 3700 0.45 5000"
