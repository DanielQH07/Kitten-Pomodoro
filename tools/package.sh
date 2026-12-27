#!/usr/bin/env bash
# Đóng gói vào dist/:
#   dist/kitten-pomodoro-extension.zip  (extension Chrome: mèo canh lướt web, dùng engine kitten2)
#   dist/kitten-pomodoro-web.zip        (bản điện thoại/PWA: kitten2 — giải nén rồi đưa lên hosting HTTPS)
#   dist/desktop/*.exe                  (bản laptop: cd desktop && npm run dist)
# Dùng tar.exe của Windows (bsdtar) để ra file zip thật; tar của Git Bash chỉ ra tar.
set -e
cd "$(dirname "$0")/.."
mkdir -p dist; rm -f dist/kitten-pomodoro-extension.zip dist/kitten-pomodoro-web.zip
bash tools/build_ext_clips.sh      # clip nhẹ cho extension, chỉ làm lại clip vừa đổi
node extension/sync.js
(cd extension && /c/Windows/System32/tar.exe -a -c -f ../dist/kitten-pomodoro-extension.zip manifest.json background.js focus.js content.js popup.html popup.js credits.html privacy.html _locales icons kitten)
(cd kitten2 && /c/Windows/System32/tar.exe -a -c -f ../dist/kitten-pomodoro-web.zip index.html boot.js app.js touch.js fireworks.js engine.js guard.js nap.js sw.js manifest.webmanifest icon-192.png icon-512.png favicon.png assets clips sounds)
echo "OK: dist/kitten-pomodoro-extension.zip + dist/kitten-pomodoro-web.zip"
