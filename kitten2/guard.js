// "Don't Wake the Cat" (chỉ trong extension): đang phiên tập trung mà mở trang bị chặn.
// warn: mèo hé một mắt, trang vẫn dùng được. hunt: mèo tỉnh, con trỏ giật mình rơi xuống sàn, mèo chạy tới cúi xuống ăn.
// Đi khỏi trang thì content.js gỡ cả khung này nên con trỏ thật về ngay lập tức.
(() => {
  const K = window.K2, { cat, clips } = K, $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(hover: none)').matches;      // không có con trỏ / ngại chuyển động: bỏ cảnh vồ
  const prey = $('#prey'), arrow = prey.querySelector('svg'), card = $('#gcard'), pill = $('#gpill');
  const P = { x: Number(q.get('x')) || innerWidth / 2, y: Number(q.get('y')) || innerHeight * 0.4, mx: 0, my: 0, mode: 'off', t: 0, a: 0, s: 1 };
  P.mx = P.x; P.my = P.y;
  let eaten = false, over = false, hunting = false;
  const send = (op) => { try { chrome.runtime.sendMessage({ k2: 'focus', op }).catch(() => {}); } catch (_) {} };

  // ---------- con trỏ ----------
  const REST = 112;                        // góc con trỏ khi nằm trên sàn
  function setPrey(mode) { P.mode = mode; P.t = 0; prey.style.display = mode === 'off' ? 'none' : 'block'; }
  function draw() { prey.style.transform = `translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px)`; arrow.style.transform = `rotate(${P.a.toFixed(1)}deg) scale(${P.s.toFixed(3)})`; }
  // Rơi theo trọng lực rồi nảy hai lần tới đúng chỗ đáp (lx). Tính sẵn từng chặng nên máy chậm hay nhanh đều rơi như nhau.
  function fall(lx) {
    const G = 3000, y1 = K.floor() - 28, h = Math.max(30, y1 - P.y), v0 = 260, t1 = (v0 + Math.sqrt(v0 * v0 + 2 * G * h)) / G, v1 = Math.min(1150, G * t1 - v0);
    P.f = { x0: P.x, y0: P.y, lx, y1, G, v0, legs: [t1, 2 * v1 * 0.34 / G, 2 * v1 * 0.14 / G], ups: [0, v1 * 0.34, v1 * 0.14], hit: 0 };
    P.f.all = P.f.legs.reduce((a, b) => a + b); prey.classList.add('low'); setPrey('fall');
  }
  addEventListener('pointermove', (e) => { P.mx = e.clientX; P.my = e.clientY; });
  K.onTick = (dt, now) => {
    if (pill.style.display === 'block') { const [x, y] = K.headScreen(), w = pill.offsetWidth; pill.style.transform = `translate(${clamp(x - w / 2, 10, innerWidth - w - 10)}px,${Math.max(10, y - 96)}px)`; }
    if (P.mode === 'off') return;
    P.t += dt;
    if (P.mode === 'cursor') { P.x = P.mx; P.y = P.my; }
    else if (P.mode === 'shock') {         // giật mình: phồng lên và run, vẫn còn trong tay bạn
      const k = Math.min(1, P.t / 0.18); P.s = 1 + 0.7 * (1 - Math.pow(1 - k, 3)); P.a = Math.sin(P.t * 62) * 13 * k; P.x = P.mx + Math.sin(P.t * 71) * 2; P.y = P.my;
    } else if (P.mode === 'fall') {
      const f = P.f, p = Math.min(1, P.t / f.all); let t = P.t, i = 0; while (i < 3 && t > f.legs[i]) t -= f.legs[i++];
      if (i > f.hit) { f.hit = i; K.sfx('thump', [0, 0.32, 0.16, 0.08][i], 2.1); if (i === 1) K.dust(P.x, f.y1 + 10, 4); }
      P.x = f.x0 + (f.lx - f.x0) * p;
      P.y = i > 2 ? f.y1 : i === 0 ? f.y0 - f.v0 * t + f.G * t * t / 2 : f.y1 - f.ups[i] * t + f.G * t * t / 2;
      const q = 1 - Math.pow(1 - p, 2.2); P.a = (REST + 360) * q * (f.lx < f.x0 ? -1 : 1);
      if (p >= 1) { setPrey('floor'); }
    } else if (P.mode === 'bite') {        // bị kéo vào dưới mõm rồi mất hút, đầu mèo che hết
      const k = Math.min(1, P.t / 0.55), e = k * k * (3 - 2 * k); P.x = P.lx - cat.dir * 9 * e; P.y = P.f.y1 + 15 * e + Math.sin(P.t * 34) * 2 * (1 - e); P.s = 1.7 * (1 - e * 0.92);
      if (k >= 1) gulped();
    }
    draw();
  };

  // ---------- diễn ----------
  // Phát một clip tới hết. Clip kẹt không tải được thì vẫn đi tiếp để người dùng không bị treo.
  function clip(id, o = {}) {
    const c = clips[id]; if (!c || over) return Promise.resolve();
    const len = (c.dur - (o.start || 0)) / (o.rate || 1) * 1000 + 2500;
    return Promise.race([new Promise((ok) => K.play(id, { ...o, onend: () => { K.setPose(c.to); ok(); } })), wait(len)]);
  }
  async function hunt() {
    if (hunting || over) return; hunting = true;
    pill.style.display = 'none'; document.body.classList.add('hunting');
    if (calm) { K.setPose('sit'); return gulped(); }
    prey.classList.remove('low'); setPrey('shock');
    K.mood('bang', 1000); K.meow(true);
    // chỗ đáp: trước mặt mèo, xa vừa một đoạn chạy, để mèo chạy đúng nhịp chân chứ không trượt
    const W = K.catW(), lo = Math.min(W * 0.36, innerWidth / 2), m = W * K.MOUTH(), dir = Math.sign(P.mx - cat.px) || cat.dir; cat.dir = dir;
    const room = (dir > 0 ? innerWidth - lo - cat.u : cat.u - lo), go = clamp(Math.abs(P.mx - cat.u) - m, W * 0.2, W * 1.15), run = Math.min(go, Math.max(0, room));
    P.lx = clamp(cat.u + dir * (run + m), 24, innerWidth - 24);
    setTimeout(() => { if (!over) fall(P.lx); }, 480);
    await clip('startle', { rate: 1.6 }); if (over) return;
    const u0 = cat.u, goal = clamp(P.lx - dir * m, lo, innerWidth - lo), dx = goal - u0, ease = (t, a, b) => { const p = clamp((t - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
    const e = K.vid('eat'), ed = clips[e] ? clips[e].dur : 3.6; let near = u0;
    if (Math.abs(dx) > W * 0.3) {
      const d = clips.run ? clips.run.dur : 1; near = goal;
      await clip('run', { rate: 1.7, move: (t) => { cat.u = u0 + dx * ease(t, d * 0.08, d * 0.92); } }); if (over) return;
    }
    // đứng cúi xuống ăn; đoạn còn lại thì nhích chân trong lúc cúi. Mõm chạm sàn ở khoảng 1/3 clip
    await clip(e, { rate: 1.25, move: (t) => { cat.u = near + (goal - near) * ease(t, 0, ed * 0.27); }, cues: [[ed * 0.36, () => setPrey('bite')]] });
    if (!eaten) gulped();                  // clip ăn thiếu hoặc kẹt
    await clip('stand_to_sit', { rate: 1.6 });
    for (let i = 0; !over; i++) {          // canh chừng: ngồi lườm rồi đi lại trước mặt
      if (clips.judge) await clip(i % 3 === 2 ? 'groom' : 'judge'); else await wait(1000);
      if (over || calm) continue;
      await clip('sit_to_stand', { rate: 1.4 }); if (over) return;
      K.startWalk(cat.u > innerWidth / 2 ? -1 : 1); cat.walkFor = 2.5 + Math.random() * 2;
      for (let k = 0; k < 80 && cat.mode === 'walk' && !over; k++) await wait(100);
      if (!over) await clip('stand_to_sit', { rate: 1.4 });
    }
  }
  function gulped() {
    if (eaten || over) return; eaten = true; setPrey('off'); parent.postMessage({ k2: 'eaten' }, '*');
    K.sfx('chirp2', 0.6, 0.8);
    setTimeout(() => { if (over) return; render(); card.style.display = 'block'; $('#gback').focus({ preventScroll: true }); }, calm ? 0 : 1700);      // để thấy mèo nhai và liếm mép đã
  }
  // Còn trên trang nhưng hết bị canh (xin phép, dừng, hỏng phiên): mèo ho con trỏ ra
  async function release(f) {
    if (over) return; over = true;
    card.style.display = pill.style.display = 'none'; document.body.classList.remove('hunting');
    if (f.last === 'failed' && f.phase === 'idle') K.toast(tr('Phiên này hỏng rồi, không được tính giờ. Làm lại phiên mới nhé', 'Focus session over, so its time doesn’t count. Start a new one?'), 4600, 'heart');
    else K.toast(tr('Trả con trỏ cho bạn nè', 'Fine. Here’s your cursor'), 3000, 'paw');
    const drop = () => { const [hx] = K.headScreen(); P.x = hx; P.y = K.floor() - 40; P.a = REST; P.s = 1.5; prey.classList.add('low'); draw(); prey.style.display = 'block'; K.landFx(0.3); prey.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1300, fill: 'forwards' }); };
    setPrey('off');
    if (eaten && !calm && clips.cough_up) { if (cat.pose !== 'sit' || cat.mode === 'walk') { await new Promise((ok) => { K.play('stand_to_sit', { rate: 3.4, onend: () => { K.setPose('sit'); ok(); } }); setTimeout(ok, 1800); }); } K.play('cough_up', { rate: 1.5, cues: [[1.9, () => K.sfx('hiss', 0.3, 1.5)], [2.5, drop]] }); await wait(3400); } else await wait(2600);
    document.body.classList.add('gone');
  }

  // ---------- chữ trên thẻ ----------
  function render() {
    const f = window.KS_focus || {}, left = Math.max(0, (f.endsAt || 0) - Date.now()), n = f.passes || 0;
    $('#gh').textContent = calm ? tr('Suỵt, đang giờ tập trung', 'Shh, it’s focus time') : tr('Mèo ăn con trỏ rồi', 'Cursor eaten');
    $('#gp').textContent = calm ? tr('Quay lại làm việc để mèo ngủ tiếp.', 'Go back to work and let the cat sleep.') : tr('Quay lại làm việc thì mèo trả lại cho.', 'Go back to work and you’ll get it back.');
    $('#gback').textContent = tr('Quay lại làm việc', 'Back to work');
    $('#gpass').textContent = n ? tr(`Mình cần trang này, 5 phút (còn ${n} lần)`, `I need this page, 5 min (${n} left)`) : tr('Hết lượt xin rồi', 'No passes left'); $('#gpass').disabled = !n;
    const m = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
    const lost = Math.round((f.lost || 0) / 60);
    $('#gxpT').textContent = tr(`Còn ${m}` + (lost ? ` · thanh tim mờ ${lost} phút` : ''), `${m} left` + (lost ? ` · ${lost} min of your bar faded` : ''));
  }
  $('#gback').onclick = () => send('back');
  $('#gpass').onclick = () => { $('#gpass').disabled = true; send('pass'); };
  setInterval(() => { if (eaten && !over) render(); }, 500);
  let lastLost = (window.KS_focus || {}).lost || 0;
  addEventListener('ks-focus', () => {
    const f = window.KS_focus;
    if (f.phase !== 'focus' || (f.passUntil || 0) > Date.now()) return release(f);
    if (f.lost > lastLost) { const el = $('#gxp'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } lastLost = f.lost;
    if (eaten) render();
  });
  // khóa cuộn: bánh xe trên khung này không được lan ra trang bên dưới
  addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End)/.test(e.key) || (e.key === ' ' && e.target.tagName !== 'BUTTON')) e.preventDefault(); });

  // ---------- bắt đầu: mèo đang ngủ ở góc xa con trỏ ----------
  let go = null; const called = new Promise((ok) => { go = ok; });
  addEventListener('message', (e) => { if (e.source !== parent || !e.data || e.data.k2 !== 'hunt') return; if (Number.isFinite(e.data.x)) { P.mx = P.x = e.data.x; P.my = P.y = e.data.y; } go(); });
  if (document.documentElement.dataset.guard === 'hunt') { document.body.classList.add('hunting'); setPrey('cursor'); draw(); go(); }
  K.loaded.then(async () => {
    cat.scale = K.PLAY(); const W = K.catW(), left = P.x > innerWidth / 2;
    cat.edge = 0; cat.floor = 0; cat.dir = left ? 1 : -1; cat.u = cat.px = left ? W * 0.55 : innerWidth - W * 0.55; cat.py = K.floor(); cat.started = true; K.setPose('lie');
    if (document.documentElement.dataset.guard === 'warn') {
      pill.style.display = 'block'; let n = 3; const say = () => { pill.textContent = tr(`Mèo nghe thấy rồi. Đi ngay thì thôi… ${n}`, `The cat heard that. Leave now… ${n}`); };
      say(); const iv = setInterval(() => { if (--n > 0 && !hunting && !over) say(); else clearInterval(iv); }, 1100);
      K.play('one_eye', { onend: () => K.setPose('lie') });
    }
    await called; hunt();
  });
  window.KS_guard = { P, hunt, release, get eaten() { return eaten; }, get over() { return over; } };
})();
