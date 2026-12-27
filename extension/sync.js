// Sao chép engine mèo (kitten2/: trang, clip, âm thanh) vào extension/kitten/ trước khi nạp / đóng gói extension.
// Không chép service worker và icon PWA (extension không dùng).
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'kitten2'), dst = path.join(__dirname, 'kitten');
for (const need of ['clips/clips.json', 'sounds/music.mp3']) if (!fs.existsSync(path.join(src, need))) { console.error('Thiếu kitten2/' + need + ' — chạy tools/build_clips.py và tools/build_sounds.py trước'); process.exit(1); }
fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(dst);
for (const f of ['index.html', 'boot.js', 'app.js', 'touch.js', 'fireworks.js', 'engine.js', 'guard.js', 'nap.js', 'favicon.png']) fs.copyFileSync(path.join(src, f), path.join(dst, f));
for (const d of ['clips', 'sounds', 'assets']) fs.cpSync(path.join(src, d), path.join(dst, d), { recursive: true });
let h = fs.readFileSync(path.join(dst, 'index.html'), 'utf8').replace(/<link rel="manifest"[^>]*>\n?/, '');
fs.writeFileSync(path.join(dst, 'index.html'), h);
console.log('synced kitten2 -> extension/kitten');
