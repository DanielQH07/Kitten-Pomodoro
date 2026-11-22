#!/usr/bin/env bash
# Bộ clip nhẹ cho app Android: 960x548 (mèo trên điện thoại chỉ hiển thị ~900px ngang), giữ kênh trong suốt.
# Kết quả: android-app/clips-lite/ (android-app/sync.js tự chép đè vào bản build). Chỉ mã hoá lại clip đã thay đổi.
set -e
cd "$(dirname "$0")/.."
mkdir -p android-app/clips-lite
enc() {
  local in="$1" out="android-app/clips-lite/$(basename "$1")"
  [ "$out" -nt "$in" ] && return 0
  ffmpeg -y -v error -c:v libvpx-vp9 -i "$in" -an -vf "scale=960:548:flags=lanczos,format=yuva420p" \
    -c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0 -b:v 0 -crf 33 -row-mt 1 -deadline good -cpu-used 3 -g 12 -threads 2 "$out.tmp.webm"
  mv "$out.tmp.webm" "$out"
}
export -f enc
ls kitten2/clips/*.webm | xargs -P 3 -I{} bash -c 'enc "{}"'
du -sh kitten2/clips android-app/clips-lite
