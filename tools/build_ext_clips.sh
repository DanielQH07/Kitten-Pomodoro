#!/usr/bin/env bash
# Bộ clip nhẹ cho extension: 1008x576 (mèo trên trang web hiển thị khung ~870px ngang), giữ kênh trong suốt.
# Kết quả: dist/clips-ext/ (extension/sync.js tự dùng nếu có đủ). Chỉ mã hoá lại clip đã thay đổi. Lần đầu mất khoảng 13 phút.
set -e
cd "$(dirname "$0")/.."
SRC=kitten2/clips OUT=dist/clips-ext
mkdir -p "$OUT/tabby"
enc() {
  local out="dist/clips-ext/${1#kitten2/clips/}"
  [ "$out" -nt "$1" ] && return 0
  ffmpeg -nostdin -y -v error -c:v libvpx-vp9 -i "$1" -an -vf "scale=1008:576:flags=lanczos,format=yuva420p" \
    -c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0 -b:v 0 -crf 35 -row-mt 1 -tile-columns 1 -deadline good -cpu-used 3 -threads 2 "$out.tmp.webm"
  mv "$out.tmp.webm" "$out"
}
export -f enc
ls $SRC/*.webm $SRC/tabby/*.webm | xargs -P 2 -I{} bash -c 'enc "{}"'
du -shc $SRC/*.webm $SRC/tabby/*.webm | tail -1; du -shc $OUT/*.webm $OUT/tabby/*.webm | tail -1
