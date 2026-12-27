// Pháo hoa chúc mừng lên cấp. Dùng chung cho mọi bản và bảng extension (popup).
// Chỉ là hình vẽ: chuột bấm xuyên qua, không có tiếng, tự dọn sau vài giây. Máy bật "giảm chuyển động" thì không bắn.
(() => {
  const COLORS = [['#F0523D', '#FFB59F'], ['#F2A90F', '#FFE08A'], ['#1FAE98', '#9BE8D8'], ['#8459E0', '#CDB7FF'], ['#EE5F9E', '#FFC0DB']];
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  let cv = null, g = null, raf = 0, shells = [], t0 = 0, W = 0, H = 0;

  // mỗi kiểu trả về các điểm đích [x, y] trong vòng tròn bán kính 1
  const SHAPES = {
    ball: (n) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n); return [Math.cos(a) * r, Math.sin(a) * r]; }),
    ring: (n) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = i % 3 ? 1 : 0.5; return [Math.cos(a) * r, Math.sin(a) * r]; }),
    heart: (n) => Array.from({ length: n }, (_, i) => { const k = i % 3 === 2 ? 0.52 : 1, a = i / n * TAU, s = Math.sin(a); return [s * s * s * k, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * k]; }),
    paw: (n) => {
      const parts = [[0, 0.38, 0.52, 0.42, 0.4], [-0.72, -0.12, 0.2, 0.27, 0.15], [-0.27, -0.6, 0.21, 0.29, 0.15], [0.27, -0.6, 0.21, 0.29, 0.15], [0.72, -0.12, 0.2, 0.27, 0.15]], out = [];
      for (const [x, y, rx, ry, share] of parts) { const m = Math.max(7, Math.round(n * share)); for (let i = 0; i < m; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / m); out.push([x + Math.cos(a) * r * rx, y + Math.sin(a) * r * ry]); } }
      return out;
    },
  };

  function shell(at, x, y, r, kind, c) {
    const n = Math.round(({ paw: 110, ball: 64, heart: 66, ring: 54 })[kind] * (Math.min(W, H) < 500 ? 0.7 : 1)), shaped = kind === 'heart' || kind === 'paw';
    return { at, x, y, r, c: COLORS[c % COLORS.length], shaped, x0: x + rnd(-0.08, 0.08) * W, rise: 0.62, life: shaped ? 2 : 1.6,
      p: SHAPES[kind](n).map(([a, b]) => ({ a: a * (shaped ? 1 : rnd(0.82, 1.08)), b: b * (shaped ? 1 : rnd(0.82, 1.08)), l: rnd(0.78, 1), w: rnd(0.8, 1.25) })) };
  }

  const line = (x1, y1, x2, y2, w, col, al) => { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  function drawShell(s, t) {
    if (t < 0) return true;
    if (t < s.rise) {      // bay lên từ mép dưới
      const f = (k) => { const e = 1 - (1 - k) * (1 - k); return [s.x0 + (s.x - s.x0) * k, H + 10 + (s.y - H - 10) * e]; }, k = t / s.rise, a = f(k), b = f(Math.max(0, k - 0.13));
      line(b[0], b[1], a[0], a[1], 7, s.c[1], 0.35); line(b[0], b[1], a[0], a[1], 3, s.c[0], 0.95); return true;
    }
    const q = t - s.rise; if (q > s.life) return false;
    if (q < 0.16) { g.globalAlpha = 0.5 * (1 - q / 0.16); g.fillStyle = s.c[1]; g.beginPath(); g.arc(s.x, s.y, s.r * (0.2 + q * 2.4), 0, TAU); g.fill(); }
    // nổ bung nhanh rồi chậm dần, sau đó rơi nhẹ
    const open = (u) => 1 - Math.exp(-(s.shaped ? 6.5 : 4.6) * Math.max(0, u)), fall = (u) => { const v = Math.max(0, u - (s.shaped ? 0.75 : 0.25)); return v * v * s.r * 0.42; };
    const o1 = open(q), o0 = open(q - 0.1), f1 = fall(q), f0 = fall(q - 0.1);
    for (const p of s.p) {
      const L = s.life * p.l, al = q >= L ? 0 : Math.min(1, (L - q) / (L * 0.45)); if (al <= 0) continue;
      const x = s.x + p.a * s.r * o1, y = s.y + p.b * s.r * o1 + f1, px = s.x + p.a * s.r * o0, py = s.y + p.b * s.r * o0 + f0, w = Math.max(3, s.r * 0.032) * p.w;
      line(px, py, x, y + 0.01, w * 2.3, s.c[1], al * 0.38);
      line(px, py, x, y + 0.01, w, s.c[0], al);
      if (al > 0.6 && (q * 9 + p.w * 20) % 1 < 0.3) { g.globalAlpha = al; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, w * 0.42, 0, TAU); g.fill(); }      // lấp lánh
    }
    return true;
  }
  function size() { const d = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = 'round'; }
  function stop() { cancelAnimationFrame(raf); raf = 0; shells = []; if (cv) { cv.remove(); cv = null; removeEventListener('resize', size); } }
  function tick(now) {
    const t = (now - t0) / 1000; g.clearRect(0, 0, W, H); shells = shells.filter((s) => drawShell(s, t - s.at));
    if (shells.length) raf = requestAnimationFrame(tick); else stop();
  }
  // big: mốc lớn (mở khóa Kiki) thì bắn nhiều hơn
  function launch({ big = false, z = 13 } = {}) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    stop(); cv = document.createElement('canvas'); cv.className = 'fireworks'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
    g = cv.getContext('2d'); document.body.appendChild(cv); size(); addEventListener('resize', size);
    const R = Math.max(62, Math.min(190, Math.min(W, H) * 0.24)), c = (Math.random() * COLORS.length) | 0;
    const plan = [[0, 0.24, 0.36, 0.8, 'ball'], [0.3, 0.76, 0.3, 0.85, 'ring'], [0.75, 0.5, 0.52, 0.95, 'heart'], [1.2, 0.16, 0.24, 0.75, 'ring'], [1.45, 0.86, 0.4, 0.8, 'ball']];
    if (big) plan.push([1.9, 0.3, 0.5, 0.9, 'heart'], [2.1, 0.7, 0.5, 0.9, 'heart'], [2.5, 0.2, 0.44, 0.85, 'ball'], [2.6, 0.8, 0.44, 0.85, 'ball']);
    plan.push([big ? 3.1 : 2, 0.5, 0.56, 1.3, 'paw']);
    shells = plan.map(([at, x, y, r, kind], i) => shell(at, Math.max(R * r * 0.9, Math.min(W - R * r * 0.9, x * W + rnd(-0.03, 0.03) * W)), Math.max(R * r + 6, y * H), R * r, kind, c + i));
    t0 = performance.now(); raf = requestAnimationFrame(tick); return true;
  }

  // Extension: mỗi cấp chỉ chúc mừng một lần, ở chỗ nào người dùng nhìn thấy trước (trang đang làm việc, lúc chơi, hoặc bảng extension).
  // base: cấp đã biết khi vừa mở, dùng cho lần đầu chưa có mốc nào được lưu. ready = false (đang tập trung): để dành, chưa bắn.
  function claim(lv, base, cb, ready = true) {
    chrome.storage.local.get('partyLv', (c) => {
      const old = c.partyLv || base, up = lv > old, next = up && ready ? lv : old;
      if (next !== c.partyLv) chrome.storage.local.set({ partyLv: next }); if (up && ready) cb(lv);
    });
  }
  window.KFireworks = { launch, stop, claim, get on() { return !!cv; }, get left() { return shells.length; } };
})();
