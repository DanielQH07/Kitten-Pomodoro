// Mèo ngủ trên trang đang làm việc (chỉ trong extension): vuốt được, nắm lên thả hoặc thảy sang chỗ khác được, không tự đi lại.
// Khung này phủ cả trang nhưng chuột xuyên qua; content.js chỉ bật nhận chuột khi con trỏ nằm đúng trên thân mèo.
(() => {
  const K = window.K2, { cat } = K, ask = document.querySelector('#napPlay'), box = document.querySelector('#napBox'), ST = chrome.storage.local;
  const tell = (m) => parent.postMessage(m, '*');
  let pos = null, up = 0, last = '';      // pos: chỗ nằm theo tỉ lệ màn hình, dùng chung cho mọi tab
  ask.onclick = () => tell({ k2: 'nap-play' });
  // bấm vào mèo không được cướp con trỏ gõ chữ của trang đang làm việc
  addEventListener('mousedown', (e) => e.preventDefault(), true);

  function place() {
    cat.scale = K.PLAY(); const [x, y] = K.napSpot(pos ? pos.x * innerWidth : innerWidth - 162, pos ? pos.y * innerHeight : innerHeight);
    cat.edge = 0; cat.floor = 1; cat.dir = 1; cat.u = cat.px = x; cat.shelfY = cat.py = y; cat.started = true;
  }
  addEventListener('resize', () => { if (cat.mode !== 'held' && cat.mode !== 'jump') { place(); mask(); } });
  K.onLand = () => { pos = { x: cat.u / innerWidth, y: cat.shelfY / innerHeight }; ST.set({ cornerPos: pos }); };
  chrome.storage.onChanged.addListener((ch, area) => {      // tab khác vừa dời mèo
    const v = area === 'local' && ch.cornerPos && ch.cornerPos.newValue; if (!v || (pos && v.x === pos.x && v.y === pos.y)) return;
    pos = v; if (cat.mode === 'idle') { place(); mask(); }
  });

  // ---------- vùng nhận chuột ----------
  const onAsk = (x, y) => { if (!rest()) return false; const r = ask.getBoundingClientRect(); return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4; };
  const over = (x, y) => onAsk(x, y) || !!K.zoneAt(x, y, 1);
  function mask() {      // lưới ô 6px: ô nào có mèo (hoặc nút mời chơi)
    if (cat.pose !== 'lie' || cat.mode === 'jump' || cat.mode === 'held') return;
    const p = K.probeCat(); if (!p) return;
    const [ax, ay] = K.frameToScreen(p.x0, p.y0), [bx, by] = K.frameToScreen(p.x1, p.y1), r = rest() ? ask.getBoundingClientRect() : null, S = 6;
    const x = Math.floor(Math.min(ax, bx, r ? r.left : 1e9)) - S, y = Math.floor(Math.min(ay, r ? r.top : 1e9)) - S, w = Math.ceil((Math.max(ax, bx, r ? r.right : 0) - x) / S) + 2, h = Math.ceil((Math.max(by, r ? r.bottom : 0) - y) / S) + 2;
    let bits = ''; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) bits += over(x + (i + 0.5) * S, y + (j + 0.5) * S) ? 1 : 0;
    const m = { k2: 'nap-mask', x, y, w, h, s: S, bits }, key = JSON.stringify(m); if (key !== last) { last = key; tell(m); }
  }
  setInterval(() => { if (document.visibilityState === 'visible') mask(); }, 700);
  addEventListener('pointermove', (e) => { if (!K.pressing && cat.mode !== 'held' && !over(e.clientX, e.clientY)) { K.leave(); tell({ k2: 'nap-off' }); } });
  // đang nhấn trên mèo: nhắc trang giữ khung này nhận chuột, để cú nhả không rơi xuống trang bên dưới
  addEventListener('pointerdown', (e) => { if (e.button === 0) tell({ k2: 'nap-on' }); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { last = ''; tell({ k2: 'nap-free' }); });
  addEventListener('message', (e) => { if (e.source === parent && e.data && e.data.k2 === 'nap-drop') K.letGo(); });

  // ---------- giờ nghỉ: mời chơi, không tự chiếm trang ----------
  const rest = () => (window.KS_focus || {}).phase === 'break';
  let was = rest();
  function paint() {
    box.classList.toggle('rest', rest());
    ask.textContent = up ? tr(`Lên Lv ${up} rồi! Chơi nha?`, `We’re Lv ${up}! Play?`) : tr('Giờ nghỉ! Chơi với mình?', 'Break time! Play with me?');
  }
  K.onTick = () => { if (!was) return; const w = ask.offsetWidth, [, y] = K.headScreen(); ask.style.transform = `translate(${Math.max(6, Math.min(innerWidth - w - 6, cat.px - w / 2)).toFixed(1)}px,${Math.max(6, y - 66).toFixed(1)}px)`; };
  const lv0 = K.bond.lv; addEventListener('ks-bond', () => { if (K.bond.lv > lv0) up = K.bond.lv; paint(); party(); });
  // xong phiên mà lên cấp: bắn pháo hoa ngay trên trang (chuột vẫn bấm xuyên qua). Đang tập trung thì để dành tới giờ nghỉ.
  const party = () => { if (cat.started && rest() && document.visibilityState === 'visible') KFireworks.claim(K.bond.lv, lv0, () => K.levelUp()); };
  document.addEventListener('visibilitychange', party);
  addEventListener('ks-focus', () => { const now = rest(); if (now && !was && document.visibilityState === 'visible') K.meow(true); was = now; paint(); });      // xong phiên: kêu một tiếng báo giờ nghỉ
  Promise.all([K.loaded, ST.get('cornerPos')]).then(([, c]) => { pos = (c && c.cornerPos) || null; place(); K.setPose('lie'); paint(); party(); });
  window.KS_nap = { mask, place, get last() { return last; } };
})();
