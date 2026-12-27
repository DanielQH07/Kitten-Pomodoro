// Sao chép bản web kitten2/ (kèm clip + âm thanh) vào android-app/www/
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'kitten2'), dst = path.join(__dirname, 'www');
for (const need of ['clips/clips.json', 'sounds/music.mp3']) if (!fs.existsSync(path.join(src, need))) { console.error('Thiếu kitten2/' + need); process.exit(1); }
fs.rmSync(dst, { recursive: true, force: true }); fs.cpSync(src, dst, { recursive: true });
fs.rmSync(path.join(dst, 'clips', 'tabby'), { recursive: true, force: true });      // mèo vằn chỉ có ở extension: bỏ ra cho APK nhẹ
// bộ clip nhẹ cho điện thoại (tools/build_lite_clips.sh), chỉ dùng khi đủ và mới hơn clip gốc
const lite = path.join(__dirname, 'clips-lite'), webm = fs.readdirSync(path.join(src, 'clips')).filter((f) => f.endsWith('.webm'));
const ready = (f) => fs.existsSync(path.join(lite, f)) && fs.statSync(path.join(lite, f)).mtimeMs >= fs.statSync(path.join(src, 'clips', f)).mtimeMs;
if (webm.every(ready)) { webm.forEach((f) => fs.copyFileSync(path.join(lite, f), path.join(dst, 'clips', f))); console.log('dùng clip nhẹ: ' + webm.length); }
else console.log('CHƯA có đủ clip nhẹ: dùng clip gốc (chạy tools/build_lite_clips.sh)');
console.log('synced kitten2 -> android-app/www');
