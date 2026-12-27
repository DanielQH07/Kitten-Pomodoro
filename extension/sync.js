// Sao chép engine mèo (kitten2/: trang, clip, âm thanh) vào extension/kitten/ trước khi nạp / đóng gói extension.
// Không chép service worker và icon PWA (extension không dùng).
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'kitten2'), dst = path.join(__dirname, 'kitten');
for (const need of ['clips/clips.json', 'sounds/music.mp3']) if (!fs.existsSync(path.join(src, need))) { console.error('Thiếu kitten2/' + need + ' — chạy tools/build_clips.py và tools/build_sounds.py trước'); process.exit(1); }
fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(dst);
for (const f of ['index.html', 'boot.js', 'app.js', 'touch.js', 'fireworks.js', 'engine.js', 'guard.js', 'nap.js', 'favicon.png']) fs.copyFileSync(path.join(src, f), path.join(dst, f));
for (const d of ['clips', 'sounds', 'assets']) fs.cpSync(path.join(src, d), path.join(dst, d), { recursive: true });
// Clip nhẹ cho extension (tools/build_ext_clips.sh): chỉ dùng khi đủ bộ và không cũ hơn clip gốc
const lite = path.join(__dirname, '..', 'dist', 'clips-ext'), webm = ['', 'tabby'].flatMap((d) => fs.readdirSync(path.join(src, 'clips', d)).filter((f) => f.endsWith('.webm')).map((f) => path.join(d, f)));
const time = (f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0), old = webm.filter((f) => time(path.join(lite, f)) < time(path.join(src, 'clips', f)));
if (!old.length) for (const f of webm) fs.copyFileSync(path.join(lite, f), path.join(dst, 'clips', f));
console.log(old.length ? `CHÚ Ý: dùng clip gốc (nặng), thiếu ${old.length} clip nhẹ — chạy: bash tools/build_ext_clips.sh` : `dùng ${webm.length} clip nhẹ`);
let h = fs.readFileSync(path.join(dst, 'index.html'), 'utf8').replace(/<link rel="manifest"[^>]*>\n?/, '');
fs.writeFileSync(path.join(dst, 'index.html'), h);
console.log('synced kitten2 -> extension/kitten');
