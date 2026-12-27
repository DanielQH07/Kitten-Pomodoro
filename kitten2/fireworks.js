// Pháo hoa chúc mừng lên cấp: ba chùm nhỏ, hơn hai giây là xong. Dùng chung cho mọi bản và bảng extension (popup).
// Chỉ là hình vẽ: chuột bấm xuyên qua, không có tiếng, tự dọn. Máy bật "giảm chuyển động" thì không bắn.
(() => {
  const COLORS = ['#F0523D', '#F2A90F', '#1FAE98', '#8459E0', '#EE5F9E'], TAU = Math.PI * 2, N = 26, LIFE = 1.3;
  const SPOTS = [[0, 0.27, 0.36], [0.4, 0.73, 0.3], [0.8, 0.5, 0.48]];      // lúc nổ (giây), vị trí theo tỉ lệ khung
  let cv = null, g = null, raf = 0, left = 0;

  function stop() { cancelAnimationFrame(raf); left = 0; if (cv) { cv.remove(); cv = g = null; } }
  function launch(z = 13) {
    stop(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const W = innerWidth, H = innerHeight, R = Math.max(60, Math.min(150, Math.min(W, H) * 0.2)), c0 = (Math.random() * COLORS.length) | 0, t0 = performance.now();
    cv = document.createElement('canvas'); cv.className = 'fireworks'; cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
    document.body.appendChild(cv); g = cv.getContext('2d'); g.lineCap = 'round'; g.lineWidth = Math.max(3, R * 0.035);
    (function tick(now) {
      const t = (now - t0) / 1000; g.clearRect(0, 0, W, H); left = 0;
      SPOTS.forEach(([at, x, y], k) => {
        const q = t - at; if (q >= LIFE) return; left++; if (q <= 0) return;
        const out = (u) => 1 - Math.exp(-4.5 * Math.max(0, u)), a = out(q), b = out(q - 0.09), drop = q * q * R * 0.22;      // bung nhanh, chậm dần rồi rơi nhẹ
        g.globalAlpha = Math.min(1, (LIFE - q) / 0.6); g.strokeStyle = COLORS[(c0 + k) % COLORS.length]; g.beginPath();      // cả chùm vẽ một nét
        for (let i = 0; i < N; i++) { const r = i % 2 ? R : R * 0.58, d = i / N * TAU, X = Math.cos(d) * r, Y = Math.sin(d) * r; g.moveTo(x * W + X * b, y * H + Y * b + drop); g.lineTo(x * W + X * a, y * H + Y * a + drop + 0.01); }
        g.stroke();
      });
      if (left) raf = requestAnimationFrame(tick); else stop();
    })(t0);
    return true;
  }

  // Extension: mỗi cấp chỉ chúc mừng một lần, ở chỗ nào người dùng nhìn thấy trước (trang đang làm việc, lúc chơi, hoặc bảng extension).
  // base: cấp đã biết khi vừa mở, dùng cho lần đầu chưa có mốc nào được lưu. ready = false (đang tập trung): để dành, chưa bắn.
  function claim(lv, base, cb, ready = true) {
    chrome.storage.local.get('partyLv', (c) => {
      const old = c.partyLv || base, up = lv > old, next = up && ready ? lv : old;
      if (next !== c.partyLv) chrome.storage.local.set({ partyLv: next }); if (up && ready) cb(lv);
    });
  }
  window.KFireworks = { launch, stop, claim, get on() { return !!cv; }, get left() { return left; } };
})();
