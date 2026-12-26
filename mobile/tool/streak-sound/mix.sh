#!/usr/bin/env bash
# Mixes the sound of the streak screen: `bash tool/streak-sound/mix.sh`.
# The times follow `beat` in src/app/streak.tsx. The sounds were generated with AI.
set -euo pipefail
cd "$(dirname "$0")"

# name, start in ms, volume, length in ms. The end fades out, unless the length is
# well past the end of the file.
sounds=(
  "build 90 0.6 5000"
  "drop 3050 0.95 12000"
  "fall 130 0.45 750"
  "splat 850 1 1000"
  "rise 1340 0.4 1000"
  "cape 1470 0.5 800"
  "launch 2050 0.7 1200"
  "boom 3040 0.75 2500"
  "fire 3150 0.38 15000"
  "land 3790 0.6 700"
  "stamp 4690 1.3 1500"
)

mix() {
  local out=$1 inputs=() filters="" labels="" i=0 name start volume length fade
  shift
  for sound in "$@"; do
    read -r name start volume length <<<"$sound"
    fade=$((length * 2 / 5 < 3000 ? length * 2 / 5 : 3000))
    inputs+=(-i "$name.mp3")
    filters+="[$i]atrim=0:${length}ms,afade=out:st=$((length - fade))ms:d=${fade}ms,"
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
