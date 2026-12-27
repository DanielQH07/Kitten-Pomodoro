// Kitten Pomodoro v2 — engine mèo dùng clip WebM trong suốt (MiniMax H3). Bản xem thử chạy trên localhost / điện thoại.
// Mô hình: mèo ở 1 trong các TƯ THẾ (stand/sit/lie/belly/held); mỗi CLIP đi từ tư thế này sang tư thế khác.
(() => {
  const FW = 1344, FH = 768, AX = 580, FEET = 716;           // khung clip; điểm neo (giữa thân, chân) trong khung
  const CAT_LEN = 940, CAT_H = 536;                          // thân mèo đứng (px trong khung)
  const MODE = document.documentElement.dataset.mode || 'web', FREE_AUDIO = MODE === 'overlay' || MODE === 'ext' || !!window.Capacitor;      // cửa sổ trong suốt / app Android: tự phát được tiếng
  const GUARD = document.documentElement.dataset.guard || '';      // extension, phiên tập trung: 'warn' | 'hunt' (guard.js điều khiển mèo) | 'nap' (nap.js: nằm ở góc cho vuốt)
  const NAP = GUARD === 'nap'
  const SMALL = Math.min(innerWidth, innerHeight) < 600;
  const BOT = () => 0, HV = () => innerHeight - (window.kittenAndroid ? 10 : 0);      // lớp phủ Android: chừa mép để không cắt chân mèo
  const ROAM = (SMALL ? 0.22 : 0.3) * 1.15, SPEED = 95;      // to hơn bản trước 15%
  const EDGE_ANGLE = { 0: 0, 1: -90, 3: 90 };
  const POSE_OF = { stand_right: 'stand', stand_left: 'stand', sit_front: 'sit', lie_side: 'lie', belly_up: 'belly', held: 'held', walk: 'stand' };
  const POSE_IMG = { stand: 'stand_right', sit: 'sit_front', lie: 'lie_side', belly: 'belly_up', held: 'held' };
  const BOTTOM = { stand: 716, sit: 724, lie: 668, belly: 612 };
  const HEAD = { stand: [1000, 250], sit: [560, 230], lie: [1080, 380], belly: [300, 430], held: [640, 140] };   // vị trí đầu trong khung (để đặt biểu cảm)
  const GRIP = [644, 70];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const norm180 = (a) => ((a + 540) % 360) - 180;
  const now_ = () => performance.now();
  const $ = (s) => document.querySelector(s);

  const stage = $('#stage'), catEl = $('#cat'), shadow = $('#shadow'), dim = $('#dim'), bubble = $('#bubble');
  const probe = document.createElement('canvas'); probe.width = 168; probe.height = 96;
  const pctx = probe.getContext('2d', { willReadFrequently: true });

  const S = window.KS;
  const fur = KTouch.Fur(catEl, FW, FH, AX, FEET, !window.kittenAndroid), hand = KTouch.Hand(document.body);
  let state = S.get(), blocking = false, tool = 'hand';
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, t: -1e9, vx: 0, vy: 0, inside: false, down: false, jab: 0, touch: false };

  // ---------- Thống kê / độ thân thiết ----------
  const BKEY = 'kitten2-bond';
  let bond; try { bond = { xp: 0, pets: 0, catches: 0, treats: 0, ...JSON.parse(localStorage.getItem(BKEY) || '{}') }; } catch (e) { bond = { xp: 0, pets: 0, catches: 0, treats: 0 }; }
  const EXT = MODE === 'ext';      // extension tính cấp theo giờ tập trung (extension/focus.js), chơi với mèo chỉ bù khúc mờ
  if (EXT) Object.assign(bond, { v: 3, sec: 0, debt: 0, lv: 1 }, window.KS_bondInit);
  let session = { pets: 0, catches: 0, treats: 0, belly: 0 };
  const level = () => EXT ? bond.lv : Math.floor(Math.sqrt(bond.xp / 8)) + 1;          // Lv2 = 8xp, Lv3 = 32xp, Lv4 = 72xp...
  const lvXp = (l) => 8 * (l - 1) * (l - 1);
  const UNLOCK_LV = 5;      // đạt cấp này (128 điểm) thì mở khóa Kiki (mèo vằn); popup extension dùng cùng công thức
  function gain(xp) {
    if (EXT) { KS_repair({ 1: 2, 2: 5, 3: 10 }[xp] || 2); return; }
    const before = level(); bond.xp += xp;
    try { localStorage.setItem(BKEY, JSON.stringify(bond)); } catch (e) {}
    renderBond();
    if (level() > before) { fireworks(); toast(tr(`Mèo thân với bạn hơn rồi! Lv ${level()}`, `The cat likes you more! Lv ${level()}`), 2600, 'heart'); const [x, y] = headScreen(); hearts(x, y, 7); meow(true); }
  }
  const fireworks = () => window.KFireworks && KFireworks.launch({ big: level() === UNLOCK_LV });
  function levelUp() {      // extension: background đã nâng cấp, khung này chỉ ăn mừng
    fireworks();
    toast(level() === UNLOCK_LV ? tr('Kiki tới chơi rồi! Chọn Kiki trong cửa sổ extension', 'Kiki unlocked! Pick Kiki in the extension popup') : tr(`Mèo thân với bạn hơn rồi! Lv ${level()}`, `The cat likes you more! Lv ${level()}`), 5000, 'star');
    const [x, y] = headScreen(); hearts(x, y, 9); meow(true);
  }
  function renderBond() {
    if (EXT) return;
    const l = level(), a = lvXp(l), b = lvXp(l + 1);
    if (window.KS_bond) window.KS_bond();
    $('#bondLv').textContent = 'Lv ' + l; $('#bondBar').style.width = Math.round(100 * (bond.xp - a) / (b - a)) + '%';
  }
  let toastTimer = 0;
  function toast(msg, ms = 2600, ic = 'paw') { const t = $('#toast'); t.innerHTML = `<img src="assets/ic-${ic}.webp" alt="">`; t.append(msg); t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }

  // ---------- Âm thanh ----------
  const A = { ac: null, master: null, buf: {}, purr: null, music: null, last: {}, purrGain: 1 };
  const SOUNDS = ['meow1', 'meow2', 'meow3', 'meow4', 'meow5', 'purr', 'scratch', 'hiss', 'chirp1', 'chirp2', 'trill1', 'trill2',
    'thump', 'swish1', 'swish2', 'rustle1', 'rustle2', 'music'];
  function audio() {
    if (!A.ac) {
      if (!FREE_AUDIO && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return null;
      A.ac = new AudioContext(); A.master = A.ac.createGain(); A.master.connect(A.ac.destination);
      SOUNDS.forEach((n) => fetch(`sounds/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => A.ac.decodeAudioData(b)).then((d) => {
        A.buf[n] = d; if (n === 'purr' && A.wantPurr) purr(true); if (n === 'music' && state.music && blocking) musicOn(true);
      }).catch(() => {}));
    }
    A.master.gain.value = state.volume;
    if (A.ac.state === 'suspended') A.ac.resume().catch(() => {});
    return A.ac;
  }
  function sfx(name, gain = 1, rate = 1, minGap = 0) {
    const ac = audio(); if (!ac || ac.state !== 'running') return;
    const n = now_(); if (minGap && n - (A.last[name] || 0) < minGap) return; A.last[name] = n;
    const b = A.buf[name]; if (!b) return;
    const src = ac.createBufferSource(); src.buffer = b; src.playbackRate.value = rate * rnd(0.96, 1.04);
    const g = ac.createGain(); g.gain.value = gain; src.connect(g).connect(A.master); src.start();
  }
  const meow = (loud) => sfx(pick(['meow1', 'meow2', 'meow3', 'meow4', 'meow5']), loud ? 1.15 : 0.6, 1, loud ? 700 : 7000);
  function loopSound(key, name, on, gain, fade) {
    const ac = audio();
    if (on) {
      if (A[key] || !ac || !A.buf[name]) return;
      const src = ac.createBufferSource(); src.buffer = A.buf[name]; src.loop = true;
      const g = ac.createGain(); g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(gain, ac.currentTime + fade);
      src.connect(g).connect(A.master); src.start(); A[key] = { src, g };
    } else if (A[key] && ac) {
      const { src, g } = A[key]; A[key] = null;
      g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(g.gain.value, ac.currentTime);
      g.gain.linearRampToValueAtTime(0, ac.currentTime + fade);
      setTimeout(() => { try { src.stop(); } catch (e) {} }, fade * 1000 + 100);
    }
  }
  const purr = (on) => { A.wantPurr = on; loopSound('purr', 'purr', on, 1.0, on ? 1.2 : 1.0); };
  function purrLouder(ms = 6000) {      // xoa liên tục: gừ to dần
    audio(); A.purrGain = Math.min(1.8, A.purrGain + 0.15); A.purrBoostUntil = Math.max(A.purrBoostUntil || 0, now_() + ms);
    if (A.purr && A.ac) A.purr.g.gain.setTargetAtTime(A.purrGain, A.ac.currentTime, 0.3);
    updatePurr();
  }
  const musicOn = (on) => loopSound('music', 'music', on && !GUARD, 0.9, 3);      // nhạc chỉ có trong giờ chơi, không bao giờ lúc bạn đang làm việc

  // ---------- Tải clip ----------
  const clips = {}, posesImg = {}, variants = {};
  // Mèo thêm (?cat=tabby) nằm ở clips/<tên>/, cùng cỡ và điểm neo với mèo mặc định ở clips/
  const CAT = level() >= UNLOCK_LV ? (new URLSearchParams(location.search).get('cat') || '').replace(/[^a-z]/g, '') : '';      // chưa mở khóa thì luôn là mèo trắng
  let DIR = CAT ? `clips/${CAT}/` : 'clips/';
  let layerZ = 1, curLayer = null;
  const mkLayer = (el) => { el.className = 'layer'; el.style.opacity = 0; catEl.appendChild(el); return el; };
  async function loadAll() {
    let res = await fetch(DIR + 'clips.json').catch(() => null);
    if (CAT && !(res && res.ok)) { DIR = 'clips/'; res = await fetch(DIR + 'clips.json'); }      // bản này không kèm mèo đó
    const man = await res.json();
    const pending = [];
    const need = NAP ? /^(sleep|one_eye|held_dangle|land|lie_down)$/ : /^(walk|run|eat|eat_b|stand_to_sit|sit_to_stand|groom|sleep|startle|judge|cough_up|one_eye)$/, only = /^(startle|judge|cough_up|one_eye)$/;      // chế độ canh chỉ tải clip của nó, chế độ chơi không tải clip canh
    for (const [id, m] of Object.entries(man)) {
      if (GUARD ? !need.test(id) : only.test(id)) continue;
      const v = mkLayer(document.createElement('video'));
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; pending.push([v, `${DIR}${id}.webm`, id]);
      if (m.zoom && m.zoom !== 1) { v.style.transformOrigin = `${AX}px ${FEET}px`; v.style.transform = `scale(${m.zoom})`; }
      clips[id] = { id, meta: m, el: v, dur: m.dur, zoom: m.zoom || 1, from: POSE_OF[m.start] || 'stand', to: POSE_OF[m.end] || 'stand' };
      const base = m.variant_of || id; (variants[base] = variants[base] || []).push(id);
    }
    for (const [name, file] of Object.entries(POSE_IMG)) {
      const i = mkLayer(new Image()); i.src = `${DIR}pose_${file}.webp`; i.classList.add('pose'); posesImg[name] = i;
    }
    // Tải từng clip một, clip hay dùng trước: mở 36 video cùng lúc trên trang nặng (YouTube) làm nghẽn bộ giải mã,
    // mèo vô hình và giật. Có ảnh đứng + clip đi bộ là mèo vào được ngay, phần còn lại tải nền.
    const FIRST = NAP ? ['sleep'] : GUARD ? ['walk', ...(GUARD === 'warn' ? ['one_eye'] : []), 'startle', 'run', 'eat', 'stand_to_sit', 'judge'] : ['walk', 'stand_to_sit', 'pet', 'groom', 'eat', 'held_dangle', 'sit_to_stand', 'run'];
    const rank = (id) => { const i = FIRST.indexOf(id); return i < 0 ? FIRST.length : i; };
    pending.sort((x, y) => rank(x[2]) - rank(y[2]));
    let done = 0;
    const load = async ([el, url]) => {
      if (!el.src) {
        // thành blob để tua tức thì và không giữ kết nối mở; lúc chờ mà mèo cần clip này thì ensure() đã gắn src thẳng
        let src = url; try { src = URL.createObjectURL(await (await fetch(url)).blob()); } catch (err) {}
        if (!el.src) el.src = src;
      }
      await ready(el, 4000); $('#loading').textContent = ++done < pending.length ? `Đang tải clip ${done}/${pending.length}…` : '';
    };
    const rest = pending.slice(1);
    await Promise.all([posesImg.stand.decode().catch(() => {}), Promise.race([load(pending[0]), new Promise((ok) => setTimeout(ok, 1500))])]);
    (async () => { if (NAP) await new Promise((ok) => addEventListener('pointermove', ok, { once: true })); for (const it of rest) await load(it); })();      // mèo ngủ góc: chuột chạm tới mèo mới tải thêm, đỡ tốn máy ở mọi tab
  }
  const isReady = (el) => el.tagName !== 'VIDEO' || el.readyState >= 2;
  const ready = (el, ms) => new Promise((ok) => { if (isReady(el)) return ok(); const t = setTimeout(ok, ms), f = () => { clearTimeout(t); ok(); }; el.addEventListener('loadeddata', f, { once: true }); el.addEventListener('error', f, { once: true }); });
  const ensure = (c) => { if (!c.el.src) c.el.src = `${DIR}${c.id}.webm`; };      // cần ngay mà chưa tới lượt tải
  // hiện video nếu đã có hình; chưa có thì tạm hiện ảnh tư thế để mèo không bao giờ vô hình
  function showVideo(el, pose) {
    if (isReady(el)) return show(el);
    show(posesImg[pose]);
    ready(el, 15000).then(() => { if (cat.clipEl === el && isReady(el)) show(el); });
  }
  const vid = (id) => { const all = variants[id] || [id], ok = all.filter((v) => clips[v] && isReady(clips[v].el)); return pick(ok.length ? ok : all); };        // chọn ngẫu nhiên 1 trong các bản (seed), ưu tiên bản đã tải xong
  function show(el) {
    if (curLayer === el) return;
    const prev = curLayer; curLayer = el;
    el.style.zIndex = ++layerZ; el.style.opacity = 1;
    if (prev) { prev.style.opacity = 0; if (prev.tagName === 'VIDEO') prev.pause(); }     // đổi lớp tức thì (không chồng 2 con mèo)
  }

  // ---------- Mèo ----------
  const cat = { mode: 'idle', pose: 'stand', edge: 0, u: 200, dir: 1, scale: ROAM, px: 0, py: 0, angle: 0, started: false,
    idleT: 0, idleDur: 1, clip: null, clipEl: null, cues: [], onend: null, move: null, walkT: 0, walkFor: 5, wantFloor: false,
    wallTop: 0, jump: null, held: null, heldSince: 0, flipSign: 1, turnA: null, hop: 0, fast: false, energy: 100, restUntil: 0,
    last: {}, pets: [], noticed: false };
  let lastT = now_();
  const floorY = (vh) => (cat.floor ? cat.shelfY : vh);      // tầng 0: đáy màn hình, tầng 1..: "kệ" vô hình phía trên
  // Số tầng theo chiều cao màn hình: laptop ngang 2 tầng, điện thoại dọc tới 4 tầng
  const nLevels = () => clamp(Math.floor(HV() / (catH() * (SMALL && innerWidth > innerHeight ? 1.05 : 1.3))), 2, 4);      // điện thoại ngang: xếp sát hơn để vẫn có 3 tầng
  const levelY = (k) => { const vh = HV(), n = nLevels(), top = Math.min(catH() * 1.2, vh * 0.45); k = clamp(k, 0, n - 1); return vh - k * (vh - top) / (n - 1); };
  const levelFor = (y) => { let best = 0, d = 1e9; for (let k = 0; k < nLevels(); k++) { const dd = Math.abs(levelY(k) - y); if (dd < d) { d = dd; best = k; } } return best; };
  const wantLevel = (tg) => (tg.kind === 'treat' ? 0 : levelFor(tg.y + catH() * 0.75));
  const anchor = (e, u, vw, vh) => (e === 0 ? [u, floorY(vh)] : e === 1 ? [vw, vh - u] : [0, u]);
  const upDir = () => (cat.edge === 1 ? 1 : -1);
  const MOUTH = () => (/tabby/.test(DIR) ? 402 : 450) / CAT_LEN;      // lúc cúi ăn, miệng cách chân bao xa (đo trên clip eat của từng con)
  const catW = () => CAT_LEN * cat.scale, catH = () => CAT_H * cat.scale;
  const cd = (k, s) => { const n = now_(); if (n - (cat.last[k] || 0) < s * 1000) return false; cat.last[k] = n; return true; };

  function setPose(p) {
    cat.mode = 'idle'; cat.pose = p; cat.idleT = 0; cat.clip = null; cat.clipEl = null; cat.onend = null; cat.move = null; cat.fast = false;
    cat.idleDur = { stand: rnd(1.2, 3), sit: rnd(3, 6), lie: rnd(9, 16), belly: rnd(4, 7), held: 99 }[p];
    if (target() && (p === 'stand' || p === 'sit')) cat.idleDur = 0.12;
    if (treats.length) cat.idleDur = 0.12;                   // đang có bánh: không nằm ì ở bất kỳ tư thế nào
    if (p === 'lie' && clips.sleep) {        // ngủ: video thở đều lặp lại thay cho ảnh tĩnh
      ensure(clips.sleep); const el = clips.sleep.el; el.loop = true; el.playbackRate = 1; cat.clip = 'sleep'; cat.clipEl = el;
      if (el.paused) el.play().then(() => { if (cat.clipEl === el) show(el); }).catch(() => show(posesImg.lie)); else show(el);
    } else show(posesImg[p]);
    updatePurr();
  }
  // phát clip; o: {cues:[[giây,fn]], move(t), onend, rate, loop}
  function play(id, o = {}) {
    const c = clips[id]; if (!c) return setPose(cat.pose);
    cat.mode = 'clip'; cat.clip = id; cat.clipEl = c.el; cat.cues = (o.cues || []).map(([t, fn]) => [t, fn, false]);
    cat.onend = o.onend || (() => setPose(c.to)); cat.move = o.move || null; cat.clipDur = c.dur; cat.pose = c.to; cat.loop = !!o.loop;
    ensure(c); cat.clipAt = now_();
    const el = c.el; el.loop = !!o.loop; el.playbackRate = (o.rate || 1) * (cel ? 1.5 : 1);      // ăn mừng: nhịp nhanh, gọn
    try { el.currentTime = o.start || 0; } catch (e) {}
    el.play().then(() => {
      if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(() => { if (cat.clipEl === el) show(el); });
      else setTimeout(() => { if (cat.clipEl === el) show(el); }, 60);
    }).catch(() => { if (cat.clipEl === el) setPose(c.to); });
    updatePurr();
  }
  const cue = (id, name, frac) => { const c = clips[id]; return c && c.meta.cues && c.meta.cues[name] != null ? c.meta.cues[name] : c ? c.dur * frac : 0; };

  function updatePurr() {
    const c = cat.clip || '';
    const want = NAP ? now_() < (A.purrBoostUntil || 0) : (blocking && cat.pose === 'sit' && cat.mode === 'idle' && cat.idleT > 1) || /^(pet|pet_sit|knead|belly_kick|headbutt)/.test(c) ||
      (cat.mode === 'idle' && (cat.pose === 'lie' || cat.pose === 'belly')) || now_() < (A.purrBoostUntil || 0);
    if (want !== !!A.wantPurr) { if (!want) A.purrGain = 1; purr(want); }
  }

  // ---------- Hiệu ứng ----------
  const fx = (cls, x, y, css = '', life = 1200, txt = '') => {
    const d = document.createElement('div'); d.className = 'fx ' + cls; d.textContent = txt;
    d.style.cssText = `left:${x}px;top:${y}px;${css}`; stage.appendChild(d); setTimeout(() => d.remove(), life); return d;
  };
  function hearts(x, y, n = 3) {
    for (let i = 0; i < n; i++) fx('heart', x - 12 + (i - (n - 1) / 2) * 22, y - 20, `animation-delay:${i * 0.1}s;--dx:${(i - (n - 1) / 2) * 16}px;background-image:url(assets/ic-${['heart', 'heart3', 'heart2'][i % 3]}.webp)`, 1700);
  }
  function dust(x, y, n = 7, dir = 0) {
    const k = Math.max(0.6, cat.scale / ROAM);
    for (let i = 0; i < n; i++) {
      const d = dir || (i % 2 ? 1 : -1);
      fx('dust', x + rnd(-10, 10) * k, y - 4, `--dx:${d * rnd(20, 60) * k}px;--dy:${-rnd(4, 22) * k}px;width:${rnd(10, 22) * k}px;height:${rnd(10, 22) * k}px`, 800);
    }
  }
  function sparkle(x, y) { for (let i = 0; i < 7; i++) fx('spark', x, y, `--dx:${rnd(-80, 80)}px;--dy:${rnd(-80, 20)}px;animation-delay:${i * 0.04}s;background-image:url(assets/ic-${pick(['star', 'star', 'star2'])}.webp)`, 1000); }
  function shake() { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }
  function frameToScreen(fx_, fy_) {
    const a = cat.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = cat.scale;
    const x = (fx_ - AX) * k * cat.flipSign, y = (fy_ - FEET) * k;
    return [cat.px + x * c - y * s, cat.py + cat.hop + x * s + y * c];
  }
  function screenToFrame(sx, sy) {
    const a = cat.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = sx - cat.px, dy = sy - cat.py - cat.hop;
    return [((dx * c + dy * s) / cat.scale) * (cat.flipSign < 0 ? -1 : 1) + AX, (-dx * s + dy * c) / cat.scale + FEET];
  }
  const feetScreen = () => frameToScreen(AX, BOTTOM[cat.pose] || FEET);
  const headScreen = () => frameToScreen(...(HEAD[cat.pose] || HEAD.stand));
  function landFx(strong = 1) { const [x, y] = feetScreen(); dust(x, y, 6 + 3 * strong); sfx('thump', 0.7 + 0.3 * strong); if (blocking && strong > 0.5) shake(); }
  // biểu cảm trên đầu: tên hình trong assets/ic-*.webp
  for (const n of ['heart', 'heart2', 'heart3', 'star', 'star2', 'bang', 'bolt', 'paw', 'fish']) new Image().src = `assets/ic-${n}.webp`;      // nạp sẵn để lần đầu hiện không bị trống
  const moodEl = $('#mood'); let moodUntil = 0;
  function mood(e, ms = 1400) { moodEl.style.backgroundImage = `url(assets/ic-${e}.webp)`; moodEl.classList.remove('pop'); void moodEl.offsetWidth; moodEl.classList.add('pop'); moodUntil = now_() + ms; }

  // ---------- Hộp bao + vùng chạm ----------
  let probeCache = null;
  function probeCat() {
    if (!curLayer) return null;
    const key = curLayer.tagName === 'VIDEO' ? curLayer.currentTime : -1, n = now_();
    if (probeCache && probeCache.el === curLayer && n - probeCache.t < (probeCache.key === key ? 400 : 90)) return probeCache.p;      // đọc điểm ảnh video tốn vài ms: 11 lần/giây là đủ
    const p = probeRaw(); probeCache = { el: curLayer, key, t: n, p }; return p;
  }
  function probeRaw() {
    try {
      const z = (curLayer.tagName === 'VIDEO' && clips[cat.clip] && clips[cat.clip].el === curLayer && clips[cat.clip].zoom) || 1;
      pctx.clearRect(0, 0, 168, 96); pctx.drawImage(curLayer, (AX - AX * z) / 8, (FEET - FEET * z) / 8, 168 * z, 96 * z);
      const d = pctx.getImageData(0, 0, 168, 96).data;
      let x0 = 168, x1 = 0, y0 = 96, y1 = 0;
      for (let y = 0; y < 96; y++) for (let x = 0; x < 168; x++) if (d[(y * 168 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return x1 > x0 ? { d, x0: x0 * 8, x1: x1 * 8, y0: y0 * 8, y1: y1 * 8 } : null;
    } catch (e) { return null; }
  }
  // 'head' | 'body' | 'tail' | null
  function zoneAt(x, y, pad = 1) {
    const [lx, ly] = screenToFrame(x, y);
    if (lx < 0 || ly < 0 || lx >= FW || ly >= FH) return null;      // ngoài khung mèo: khỏi dò ảnh (rẻ, gọi được ở mỗi lần di chuột)
    const p = probeCat(); if (!p) return null;
    const px = (lx / 8) | 0, py = (ly / 8) | 0; let hit = false;
    for (let j = -pad; j <= pad && !hit; j++) for (let i = -pad; i <= pad; i++) {
      const xx = px + i, yy = py + j; if (xx >= 0 && yy >= 0 && xx < 168 && yy < 96 && p.d[(yy * 168 + xx) * 4 + 3] > 40) { hit = true; break; }
    }
    if (!hit) return null;
    const bw = p.x1 - p.x0, bh = p.y1 - p.y0, pose = cat.pose;
    if (pose === 'sit') {
      if (ly < p.y0 + 0.42 * bh && Math.abs(lx - 560) < 0.3 * bw) return 'head';
      return lx < p.x0 + 0.3 * bw && ly > p.y0 + 0.7 * bh ? 'tail' : 'body';
    }
    if (pose === 'lie') return lx > p.x1 - 0.36 * bw ? 'head' : lx < p.x0 + 0.22 * bw ? 'tail' : 'body';
    if (pose === 'belly' || pose === 'held') return 'body';
    if (lx > p.x1 - 0.34 * bw && ly < p.y0 + 0.62 * bh) return 'head';
    return lx < p.x0 + 0.26 * bw ? 'tail' : 'body';
  }

  // ---------- Di chuyển trên cạnh màn hình ----------
  function moveAlong(dist, W, vw, vh) {
    cat.u += cat.dir * dist;
    if (cat.edge === 0) {
      const lo = cat.exit || cat.enter ? -W : Math.min(W * 0.36, vw / 2), hi = vw - lo;          // cho phép thò 1 phần ra ngoài mép
      if (cat.u >= hi) { cat.u = hi; return 'end'; }
      if (cat.u <= lo) { cat.u = lo; return 'end'; }
      return null;
    }
    const lo = Math.min(W / 2, vh / 2), top = Math.max(lo, Math.min(cat.wallTop, vh - lo));
    let h = cat.edge === 1 ? cat.u : vh - cat.u, res = null;
    if (h >= top) { h = top; res = 'top'; } else if (h <= lo) { h = lo; res = 'bottom'; }
    cat.u = cat.edge === 1 ? h : vh - h; return res;
  }
  function startJump(edge, u, dir, vw, vh, H, floor = 0, shelfY = cat.shelfY) {
    let [x, y] = anchor(edge, u, vw, vh); if (edge === 0) y = floor ? shelfY : vh;
    const up = Math.max(0, cat.py - y);
    cat.jump = { t: 0, dur: 0.6 + Math.min(0.35, up / 1400), from: { x: cat.px, y: cat.py, a: cat.angle }, to: { edge, u, dir, x, y, a: EDGE_ANGLE[edge], floor, shelfY }, arc: Math.max(60, H * 0.45) + up * 0.25 };
    cat.mode = 'jump'; cat.dir = dir; cat.turnA = null; playWalkLoop(1); meow(false);
  }
  const jumpToWall = (vw, vh, W, H) => { const e = cat.dir > 0 ? 1 : 3, lo = Math.min(W / 2, vh / 2); cat.wallTop = Math.max(W + 40, vh * rnd(0.4, 0.8)); startJump(e, e === 1 ? lo : vh - lo, e === 1 ? 1 : -1, vw, vh, H); };
  const jumpToFloor = (vw, vh, W, H) => { const r = cat.edge === 1, lo = Math.min(W / 2, vw / 2); startJump(0, r ? vw - lo - 0.15 * W : lo + 0.15 * W, r ? -1 : 1, vw, vh, H); };

  // quay trái/phải: nhảy nhẹ một cái và lật hướng (0,3 giây)
  function turnTo(d) {
    if (!d || d === cat.dir || cat.turnA) return false;
    if (clips.turn && cat.mode === 'idle' && cat.pose === 'stand' && cat.edge === 0) {     // có clip quay đầu thật (H3) thì dùng
      play('turn', { rate: target() ? 2 : 1.4, onend: () => { cat.dir = d; setPose('stand'); } }); return true;
    }
    cat.turnA = { t: 0, dur: 0.3, from: cat.dir }; cat.dir = d;
    if (cat.edge === 0 && cat.mode !== 'held') { const [x, y] = feetScreen(); dust(x, y, 3); }
    return true;
  }
  function playWalkLoop(rate) {
    const c = clips.walk; if (!c) return;
    ensure(c); cat.clip = 'walk'; cat.clipEl = c.el; c.el.loop = true; c.el.playbackRate = rate;
    if (c.el.paused) c.el.play().catch(() => {});
    showVideo(c.el, 'stand'); cat.cues = []; cat.loop = true;
  }
  function startWalk(dir, fast = false) {
    cat.mode = 'walk'; cat.pose = 'stand'; cat.walkT = 0; cat.walkFor = rnd(4, 10); cat.fast = fast;
    cat.onend = null; cat.move = null; if (dir && dir !== cat.dir) turnTo(dir);
    playWalkLoop(fast ? 1.8 : 1); updatePurr();
  }

  // ---------- Hành động ----------
  const tired = (n) => { cat.energy = Math.max(0, cat.energy - n); };
  const ACT = {
    standToSit: (then) => play('stand_to_sit', { rate: target() ? 1.6 : 1, onend: () => { setPose('sit'); then && then(); } }),
    sitToStand: (then) => play('sit_to_stand', { rate: target() ? 1.7 : 1, onend: () => { setPose('stand'); then && then(); } }),
    lieDown: (then) => play('lie_down', { onend: () => { setPose('lie'); then && then(); } }),
    getUp: () => play('get_up', { rate: target() ? 1.9 : 1 }),
    groom: () => play('groom'),
    knead: () => play('knead', { cues: [[0.5, () => mood('heart', 1600)]] }),
    watch: () => play('watch_track', { cues: [[0.4, () => sfx(pick(['chirp1', 'chirp2']), 0.7, 1, 4000)]] }),
    swat: () => { tired(3); play('swat', { cues: [[cue('swat', 'swish', 0.3), () => sfx('swish2', 1)]] }); },
    bite: (onBite) => { tired(3); play('catch_bite', { cues: [[cue('catch_bite', 'bite', 0.65), () => { const [x, y] = frameToScreen(AX + 120, 650); sparkle(x, y); sfx(pick(['trill1', 'trill2']), 0.9); onBite && onBite(); }]] }); },
    headbutt: () => play('headbutt', { cues: [[0.5, () => meow(false)], [1.2, () => { const [x, y] = headScreen(); hearts(x, y, 2); }]] }),
    reach: () => { tired(4); play('reach_up', { cues: [[cue('reach_up', 'swish', 0.3), () => sfx('swish1', 0.8)], [0.2, () => sfx(pick(['chirp1', 'chirp2']), 0.7, 1, 3000)]] }); },
    scratch: () => play('scratch', { cues: [[0.25, () => sfx('hiss', 0.45, 1, 1500)], [cue('scratch', 'swish', 0.4), () => sfx('swish2', 0.8)]] }),
    crouchPounce: (getX) => { if (Math.random() < 0.35) return ACT.pounce(getX); play(vid('crouch_wiggle'), { rate: 1.3, cues: [[0.3, () => mood('bang', 900)]], onend: () => ACT.pounce(getX) }); },
    pounce: (getX) => {
      const id = vid('pounce'); if (!clips[id]) return setPose('stand');
      tired(12);
      const tx = typeof getX === 'function' ? getX() : getX;
      const dx = tx == null ? cat.dir * catW() * 0.5 : tx - cat.px;
      if (Math.sign(dx) && Math.sign(dx) !== cat.dir) { cat.dir = Math.sign(dx); }
      const dist = clamp(dx, -catW() * 1.6, catW() * 1.6), t0 = cue(id, 'move0', 0.3), t1 = cue(id, 'move1', 0.5), u0 = cat.u;
      play(id, {
        cues: [[cue(id, 'swish', 0.3), () => { sfx('swish1', 1); meow(false); }], [cue(id, 'thump', 0.5), () => { landFx(0.7); caught(); }]],
        move: (t) => { const p = clamp((t - t0) / (t1 - t0), 0, 1), e = p * p * (3 - 2 * p); cat.u = u0 + dist * e; },
      });
    },
    run: (tx, after) => {   // phi nhanh tới tx (tua nhanh clip run)
      const id = vid('run'); if (!clips[id]) return startWalk(Math.sign(tx - cat.px), true);
      tired(8);
      const dx = tx - cat.px; cat.dir = Math.sign(dx) || cat.dir;
      const dist = Math.sign(dx) * Math.min(Math.abs(dx), catW() * 4), u0 = cat.u, dur = clips[id].dur;
      let lastDust = 0;
      play(id, { rate: 1.3, onend: after || null,
        move: (t) => { const p = clamp(t / dur, 0, 1), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; cat.u = u0 + dist * e;
          if (t - lastDust > 0.18 && p > 0.1 && p < 0.9) { lastDust = t; const [x, y] = feetScreen(); dust(x - cat.dir * catW() * 0.3, y, 2, -cat.dir); } } });
    },
    // ăn: mèo đứng cúi xuống ăn (clip eat); chưa có clip thì ngồi xuống rồi ngoạm
    eat: (onEat) => clips.eat ? play('eat', { cues: [[clips.eat.dur * 0.35, () => { sfx(pick(['trill1', 'trill2']), 0.7); onEat && onEat(); }]] })
      : ACT.standToSit(() => ACT.bite(onEat)),
    // meme (hành động ngẫu nhiên): đi vài bước rồi ngồi xuống như trong clip meme
    meme: () => {
      const c = clips.meme; if (!c) return ACT.standToSit();
      const ws = c.meta.walk_sec || 3.8, sp = SPEED * Math.pow(cat.scale / ROAM, 0.6); let lt = 0;
      play('meme', { move: (t) => { const d = Math.max(0, Math.min(t, ws) - lt); lt = Math.min(t, ws);
        const W = catW(), lo = Math.min(W * 0.36, innerWidth / 2); cat.u = clamp(cat.u + cat.dir * sp * d, lo, innerWidth - lo); } });
    },
    bellyRoll: () => play('belly_roll', { cues: [[cue('belly_roll', 'thump', 0.45), () => sfx('thump', 0.5)], [1.5, () => mood('heart', 1500)]] }),
    bellyKick: (n = 2) => { let k = 0; const go = () => play('belly_kick', { onend: () => { if (++k < n) go(); else setPose('belly'); }, cues: [[0.2, () => meow(false)]] }); go(); },
    bellyReturn: () => play('belly_return', { rate: target() ? 1.8 : 1 }),
    zoomies: (n = 3) => {   // chạy loạn: phi qua lại vài lần
      mood('bolt', 1000); meow(true); cat.zoom = true;
      const vw = innerWidth; let k = 0;
      const go = () => {
        if (k++ >= n || target()) { cat.zoom = false; return setPose('stand'); }
        const goal = cat.u < vw / 2 ? rnd(vw * 0.65, vw * 0.9) : rnd(vw * 0.1, vw * 0.35);
        if (Math.sign(goal - cat.u) !== cat.dir) turnTo(Math.sign(goal - cat.u));
        setTimeout(() => ACT.run(goal, () => { setPose('stand'); cat.idleDur = 99; setTimeout(go, 250); }), 320);
      };
      go();
    },
  };
  // nhảy lên kệ ở nửa trên màn hình / nhảy xuống đáy
  function hopLevel(floor, toward) {
    const vw = innerWidth, vh = HV(), W = catW(), H = catH();
    if (cat.edge !== 0 || cat.mode === 'held' || cat.mode === 'fall' || cat.mode === 'jump') return false;
    if (cat.pose === 'sit') { ACT.sitToStand(() => hopLevel(floor, toward)); return true; }
    if (cat.pose !== 'stand') return false;
    const lo = Math.min(W * 0.36, vw / 2), dir = toward != null ? (Math.sign(toward - cat.u) || cat.dir) : cat.dir;
    const u = clamp(toward != null ? toward : cat.u + dir * W * rnd(0.5, 0.9), lo, vw - lo);
    floor = clamp(floor, 0, nLevels() - 1); if (floor === (cat.floor || 0)) return false;
    const shelfY = floor ? levelY(floor) : cat.shelfY;
    if (Math.sign(u - cat.u) && Math.sign(u - cat.u) !== cat.dir) cat.dir = Math.sign(u - cat.u);
    cat.wantShelf = 0; setPose('stand'); sfx(pick(['swish1', 'swish2']), 0.6); if (Math.random() < 0.4) meow(false);
    startJump(0, u, cat.dir, vw, vh, H, floor, shelfY); cat.jump.level = true; cat.u = u;
    return true;
  }
  function caught() {   // vồ xong: rơi gần đồ chơi -> bắt được
    const tg = target(); if (!tg || tg.kind === 'treat') return;
    if (Math.abs(tg.x - cat.px) < catW() * 0.7) {
      sparkle(tg.x, tg.y); sfx(pick(['trill1', 'trill2']), 0.9); toyHide = now_() + 900; if (tg.kind === 'feather') wand.grab(750, now_());
      session.catches++; bond.catches++; gain(3);
      const c = ++combo.n; combo.t = now_(); toast(tr('Bắt được!', 'Got it!') + (c > 1 ? ` x${c}` : ''), 1600, 'star');
    }
  }
  const combo = { n: 0, t: 0 };
  let toyHide = 0;

  // ---------- Đồ chơi: laser / cần câu / bánh thưởng ----------
  const toyActive = () => (tool === 'laser' || tool === 'feather') && ptr.inside && now_() - ptr.t < (ptr.touch ? 6000 : 5000);
  function target() {
    if (treats.length) { const t = treats[0]; return { x: t.x, y: HV() - 10, kind: 'treat' }; }
    if (!toyActive()) return null;
    if (tool === 'laser') return { x: ptr.x, y: ptr.y, kind: 'laser' };
    return { x: wand.fx, y: wand.fy, kind: 'feather' };
  }
  function toyDecide(tg) {
    if (cat.edge !== 0) { cat.wantFloor = true; return false; }
    if (cat.turnA) return true;
    const dx = tg.x - cat.px, adx = Math.abs(dx), face = Math.sign(dx) || cat.dir, W = catW();
    const rel = (cat.py - tg.y) / catH(), feather = tg.kind === 'feather', moving = now_() - ptr.t < 600;
    if (!cat.noticed) { cat.noticed = true; mood('bang', 900); sfx(pick(['chirp1', 'chirp2']), 0.7, 1, 3000); }
    {
      const want = wantLevel(tg), cur = cat.floor || 0;
      if (want !== cur && cd('hop', 2.5)) { if (hopLevel(cur + Math.sign(want - cur) * Math.min(2, Math.abs(want - cur)), tg.x - face * W * 0.45)) return true; }
    }
    if (tg.kind === 'treat') {            // đi bộ tới chỗ cá rồi cúi xuống ăn
      if (cat.pose === 'sit') { ACT.sitToStand(); return true; }
      if (face !== cat.dir && adx > W * 0.15) { turnTo(face); return true; }
      if (adx > W * 0.48) { startWalk(face, adx > W * 1.8); return true; }
      ACT.eat(eatTreat);
      if (cat.clip === 'eat') { const u0 = cat.u, lo = Math.min(W * 0.36, innerWidth / 2), d = clamp(clamp(tg.x - face * W * MOUTH(), lo, innerWidth - lo) - u0, -W * 0.2, W * 0.2); cat.move = (t) => { const p = clamp(t / (cat.clipDur * 0.28), 0, 1); cat.u = u0 + d * p * p * (3 - 2 * p); }; }      // nhích cho miệng tới đúng miếng cá
      return true;
    }
    if (cat.energy < 20 && now_() > cat.restUntil) {     // mệt: nằm nghỉ, xoa đầu cho mau lại sức
      cat.restUntil = now_() + 15000;
      if (cat.pose === 'stand') ACT.lieDown(); else ACT.sitToStand(() => ACT.lieDown()); return true;
    }
    if (now_() < cat.restUntil) return false;
    if (cat.pose === 'sit') {
      if (feather && ptr.jab && now_() - ptr.jab < 500 && adx < W * 0.9 && cd('act', 1.2)) { ptr.jab = 0; ACT.bite(); return true; }
      if (rel > 0.6 || adx > W * 0.9) { ACT.sitToStand(); return true; }
      if (adx < W * 0.8 && cd('act', 1.6)) { Math.random() < 0.6 ? ACT.swat() : ACT.watch(); return true; }
      if (moving && cd('watch', 3)) { ACT.watch(); return true; }
      return false;
    }
    if (cat.pose !== 'stand') return false;
    if (face !== cat.dir && adx > W * 0.2) { turnTo(face); return true; }
    if (adx > W * 2.2) { ACT.run(tg.x - face * W * 0.5); return true; }
    if (adx > W * 0.95) { startWalk(face, true); return true; }
    if (!cd('act', 0.6)) return false;
    const tx = () => (target() ? target().x : null);
    if (feather && rel > 0.8) { ACT.reach(); return true; }
    if (feather && ptr.jab && now_() - ptr.jab < 500) { ptr.jab = 0; ACT.pounce(tx); return true; }
    if (!feather || rel < 0.4) { ACT.crouchPounce(tx); return true; }
    const r = Math.random(); r < 0.4 ? ACT.headbutt() : r < 0.7 ? ACT.crouchPounce(tx) : ACT.standToSit(); return true;
  }
  // có bánh / đồ chơi mới: clip rảnh rỗi đang chạy được tua nhanh để mèo phản ứng sớm (không cắt ngang hình)
  function hurry() {
    if (cat.mode === 'clip' && cat.clipEl && !cat.loop && cat.clip !== 'eat') cat.clipEl.playbackRate = Math.max(cat.clipEl.playbackRate, 2.2);
    if (cat.mode === 'idle') cat.idleT = cat.idleDur;
  }
  // bánh thưởng
  const treats = []; let treatsLeft = 3;
  function dropTreat(x, y) {
    if (treatsLeft <= 0) { toast(tr('Hết bánh cho giờ nghỉ này rồi', 'No more treats this break'), 1800, 'fish'); return; }
    cel = null; treatsLeft--; renderTreat();
    const el = document.createElement('div'); el.className = 'treat'; stage.appendChild(el); x = clamp(x, 40, innerWidth - 40); el.style.transform = `translate(${x - 23}px,${y - 34}px)`;
    treats.push({ x, y, vy: 0, el, landed: false, sq: 0, sv: 0, rot: rnd(-25, 25), spin: rnd(-160, 160) });
    hurry();
  }
  function eatTreat() {
    const t = treats.shift(); if (!t) return;
    t.el.classList.add('eaten'); setTimeout(() => t.el.remove(), 900); session.treats++; bond.treats++; gain(2); meow(true); const [x, y] = headScreen(); hearts(x, y, 4);
    cat.energy = Math.min(100, cat.energy + 25);
  }
  const renderTreat = () => { $('#treatN').textContent = treatsLeft; };

  // ---------- AI khi rảnh ----------
  function weighted(list) {
    const t = list.reduce((s, [w]) => s + w, 0); let r = Math.random() * t;
    for (const [w, fn] of list) { if ((r -= w) <= 0) return fn(); }
  }
  let cel = null;
  function decide() {
    if (GUARD) return;
    if (cel) return celStep();
    if (cat.wantFloor && cat.edge !== 0) return startWalk();
    const tg = target();
    if (tg && (cat.pose === 'stand' || cat.pose === 'sit')) { if (toyDecide(tg)) return; setPose(cat.pose); cat.idleDur = 0.2; return; }
    if (!tg) cat.noticed = false;
    if (tg && (cat.pose === 'lie' || cat.pose === 'belly') && (tg.kind === 'treat' || (cd('wakeF', 4) && Math.random() < 0.5))) {   // có bánh: dậy ngay; cần câu: thỉnh thoảng dậy
      mood('bang', 900); return cat.pose === 'belly' ? ACT.bellyReturn() : ACT.getUp();
    }
    const here = blocking, idleUser = now_() - ptr.t > 9000;
    if (cat.pose === 'stand') {
      if (blocking && cat.edge !== 0) return startWalk();
      weighted([[here ? 40 : 50, () => startWalk(Math.random() < 0.5 ? 1 : -1)], [here && !(cat.floor && now_() < (cat.shelfHold || 0)) ? (nLevels() > 2 ? 24 : cat.floor ? 14 : 12) : 0, () => { const c = cat.floor || 0, n = nLevels(); return hopLevel(c === 0 ? 1 : c === n - 1 ? c - 1 : c + (Math.random() < 0.5 ? 1 : -1)) || setPose('stand'); }], [here ? 35 : 12, () => ACT.standToSit(() => meow(here))],
        [here ? 8 : 5, () => ACT.lieDown()], [7, ACT.headbutt], [5, ACT.reach], [8, () => ACT.crouchPounce(null)],
        [here ? 0 : 6, () => { turnTo(-cat.dir); setPose('stand'); }],
        [clips.meme ? 5 : 0, ACT.meme], [cat.energy > 60 ? 4 : 0, () => ACT.zoomies(here ? 2 : 3)], [here && idleUser ? 10 : 0, askAttention]]);
    } else if (cat.pose === 'sit') {
      weighted([[26, ACT.groom], [14, ACT.watch], [8, ACT.swat], [5, () => ACT.bite()], [here ? 6 : 24, () => ACT.sitToStand()], [18, () => setPose('sit')],
        [here && idleUser ? 12 : 0, askAttention]]);
    } else if (cat.pose === 'lie') {
      if (now_() < cat.restUntil) return setPose('lie');
      weighted([[30, ACT.knead], [here ? 10 : 25, ACT.getUp], [40, () => setPose('lie')]]);
    } else if (cat.pose === 'belly') ACT.bellyReturn();
  }
  function askAttention() {   // mèo đòi chơi khi bạn để yên lâu
    if (!cd('ask', 25)) return setPose(cat.pose);
    meow(true); mood('paw', 2000);
    setPose(cat.pose); cat.idleDur = 3;
  }

  // ---------- Ăn mừng khi đạt mốc chuỗi Pomodoro (ghép từ clip có sẵn, tối đa ~10 giây, chạm vào mèo là bỏ qua) ----------
  function maybeCelebrate() {
    const c = window.KS_streak && KS_streak.take(); if (!c) return;
    const xp = { 1: 5, 2: 15, 3: 40 }[c.tier];
    gain(xp);          // cộng điểm trước để lời chúc không bị thông báo lên cấp đè mất
    toast({ 1: `${c.n} phiên liền, giỏi lắm!`, 2: `Xong ${c.n} phiên! Mèo ăn mừng, +3 bánh`, 3: `Ngày xuất sắc: ${c.n} phiên! +3 bánh` }[c.tier], 4200, c.tier > 1 ? 'star' : 'paw');
    meow(true); const [hx, hy] = headScreen(); hearts(hx, hy, c.tier * 3);
    if (c.tier > 1) { treatsLeft += 3; renderTreat(); }
    const dash = () => ACT.run(cat.u < innerWidth / 2 ? innerWidth * 0.75 : innerWidth * 0.25, () => setPose('stand'));
    const up = () => hopLevel(nLevels() - 1) || setPose('stand'), down = () => hopLevel(0) || setPose('stand');
    const roll = () => ACT.lieDown(() => ACT.bellyRoll()), kick = () => (cat.pose === 'belly' ? ACT.bellyKick(2) : setPose(cat.pose));
    const burst = () => { const [x, y] = headScreen(); hearts(x, y, 7); sparkle(x, y); setPose(cat.pose); };
    cel = { until: now_() + 6500,      /* mốc để bắt đầu bước mới; bước cuối chạy nốt, tổng dưới ~10 giây */ steps: c.tier === 1 ? [ACT.headbutt] : c.tier === 2 ? [dash, up, down, roll, kick] : [dash, up, burst, down, roll, burst, kick] };
  }
  function celStep() {
    const f = now_() < cel.until ? cel.steps.shift() : null;
    if (!f) { cel = null; setPose(cat.pose); return; }
    f();
  }

  // ---------- Xoa đầu / chạm ----------
  function petAt(x, y, stroke) {
    if (NAP) {      // đang ngủ lúc bạn làm việc: gừ gừ, thỉnh thoảng hé một mắt, không dậy và không tính điểm
      hearts(x, Math.max(44, y - 6), stroke ? 1 : 2); purrLouder();
      if (cat.mode === 'idle' && cd('peek', 9)) play('one_eye', { onend: () => setPose('lie') });
      return;
    }
    hearts(x, y - 14, stroke ? 1 : 3); purrLouder(); session.pets++; bond.pets++; gain(1);
    cat.energy = Math.min(100, cat.energy + 6);
    const n = now_(); cat.pets = cat.pets.filter((t) => n - t < 12000); cat.pets.push(n);
    if (Math.random() < 0.35) meow(false);
    if (cat.mode === 'held' || cat.turnA) return;
    if (cat.mode === 'clip' && /^(pet|headbutt|knead|belly|lie_down|stand_to_sit|sit_to_stand)/.test(cat.clip)) return;   // đang hưởng thụ thì để yên
    if (cat.mode !== 'idle' && cat.mode !== 'walk' && !(cat.mode === 'clip' && /^(groom|watch|swat)/.test(cat.clip))) return;
    const k = cat.pets.length;
    if (cat.pose === 'stand' || cat.mode === 'walk') {
      cat.pose = 'stand';
      if (k >= 7 && level() >= 2 && Math.random() < 0.5) { mood('heart', 1800); return ACT.lieDown(() => ACT.bellyRoll()); }
      if (k >= 3 && Math.random() < 0.45) return ACT.headbutt();
      play(vid('pet'));
    } else if (cat.pose === 'sit') {
      if (k >= 6 && Math.random() < 0.3) return ACT.groom();
      play('pet_sit');
    } else if (cat.pose === 'lie') { if (k >= 2 && cat.mode === 'idle') ACT.knead(); }
    else if (cat.pose === 'belly') { if (cat.mode === 'idle') { session.belly++; ACT.bellyKick(1 + (Math.random() < 0.5)); } }
  }
  // Chỉ rê chuột qua lại trên mèo, không nhấn: gừ gừ, lâu lâu một trái tim. Không tính điểm, không làm mèo đổi tư thế.
  const HV_ = { d: 0, t: 0, heart: 0 };
  function hoverPet(x, y, dist) {
    const n = now_(); if (n - HV_.t > 1200) { HV_.d = 0; dist = 0; } HV_.t = n; HV_.d += Math.min(dist, 80); HV_.heart += Math.min(dist, 80);
    if (HV_.d < 50) return;      // lướt ngang qua thì thôi
    HV_.d = 25; purrLouder(2500);
    if (HV_.heart > 260) { HV_.heart = 0; hearts(x, Math.max(44, y - 10), 1); }
  }
  function touchCat(x, y, zone) {
    if (cat.mode === 'held') return;
    if (NAP) return petAt(x, y);
    if (cat.pose === 'belly') { if (cat.mode === 'idle') { session.belly++; gain(2); hearts(x, y, 2); ACT.bellyKick(2); } return; }
    if (zone === 'head') return petAt(x, y);
    const busy = cat.mode !== 'idle' && cat.mode !== 'walk';
    if (zone === 'tail') {                         // chạm đuôi: mèo quay lại cào
      sfx('hiss', 0.4, 1, 1500);
      if (busy) return;
      if (cat.pose === 'sit') return ACT.swat();
      if (cat.pose === 'lie') return ACT.getUp();
      return ACT.scratch();
    }
    sfx('scratch', 0.5, 1.1, 600);
    if (busy) return;
    if (cat.pose === 'lie') ACT.bellyRoll();
    else if (cat.pose === 'sit') Math.random() < 0.6 ? ACT.swat() : ACT.groom();
    else Math.random() < 0.5 ? ACT.headbutt() : ACT.scratch();
  }
  function startDrag() {
    cat.mode = 'held'; cat.pose = 'held'; cat.held = {}; cat.heldSince = now_(); A.hiss = false; cat.clip = null; cat.clipEl = null; cat.onend = null; cat.move = null;
    cat.edge = 0; cat.angle = 0; cat.jump = null; cat.turnA = null; cat.zoom = false; cat.floor = 0;
    const c = clips.held_dangle; if (c) { ensure(c); c.el.loop = true; c.el.currentTime = 0; c.el.play().catch(() => {}); cat.clipEl = c.el; showVideo(c.el, 'held'); } else show(posesImg.held);
    if (NAP) for (const k of ['land', 'lie_down']) if (clips[k]) ensure(clips[k]);
    meow(!NAP); updatePurr(); document.body.classList.add('dragging');
  }
  function endDrag(flick = false) {
    document.body.classList.remove('dragging');
    for (const k of ['held_dangle', 'hiss_squirm']) if (clips[k]) clips[k].el.pause();
    A.hiss = false;
    // lấy theo vị trí ngón tay (mèo có thể đang đuổi theo chậm một nhịp khi máy bận)
    cat.angle = 0; cat.px = ptr.x - (GRIP[0] - AX) * cat.scale; cat.py = ptr.y - (GRIP[1] - FEET) * cat.scale;
    if (NAP) return toss();
    const u = clamp(cat.px, catW() * 0.36, innerWidth - catW() * 0.36), top = nLevels() - 1;
    if (flick && levelY(top) < cat.py) {      // hất lên: mèo bay lên tầng cao nhất
      cat.shelfHold = now_() + rnd(20000, 40000); cat.pose = 'stand'; setPose('stand');
      startJump(0, u, cat.dir || 1, innerWidth, HV(), catH(), top, levelY(top)); cat.jump.level = true; cat.u = u;
      return;
    }
    const k = flick ? top : landLevel(cat.py);
    if (k && levelY(k) < cat.py) {                       // kệ cao hơn chân mèo một chút: nhảy nhẹ lên thay vì giật hình
      cat.shelfHold = now_() + rnd(20000, 40000); setPose('stand');
      startJump(0, u, cat.dir || 1, innerWidth, HV(), catH(), k, levelY(k)); cat.jump.level = true; cat.u = u;
      return;
    }
    cat.u = u; fallTo(k);
  }
  // Mèo ngủ ở trang làm việc: thả đâu nằm đó, thảy thì bay theo đà tay rồi đáp
  const napSpot = (x, y) => [clamp(x, catW() * 0.55, innerWidth - catW() * 0.55), clamp(y, catH() * 0.75, HV() - 6)];
  function toss() {
    const n = now_(), still = n - (ptr.pt || 0) > 90, vx = still ? 0 : clamp(ptr.vx, -3200, 3200), vy = still ? 0 : clamp(ptr.vy, -3200, 3200);
    const [x, y] = napSpot(cat.px + vx * 0.24, cat.py + vy * 0.24), far = Math.hypot(x - cat.px, y - cat.py);
    cat.mode = 'jump'; cat.pose = 'held'; cat.clip = null; cat.clipEl = null; cat.onend = null; cat.move = null; cat.turnA = null; show(posesImg.held);
    cat.jump = { t: 0, dur: 0.22 + Math.min(0.5, far / 1500), from: { x: cat.px, y: cat.py, a: 0 }, to: { edge: 0, u: x, dir: cat.dir, x, y, a: 0, floor: 1, shelfY: y }, arc: Math.min(110, far * 0.22) };
    if (far > 160) sfx('swish1', 0.4);
  }
  function napLand() {
    const down = () => { if (clips.lie_down) play('lie_down', { rate: 1.5, onend: () => setPose('lie') }); else setPose('lie'); }, th = cue('land', 'thump', 0.48);
    if (K2.onLand) K2.onLand();
    if (clips.land) play('land', { start: Math.max(0, th - 0.12), rate: 1.5, cues: [[th, () => { const [x, y] = feetScreen(); dust(x, y, 6); sfx('thump', 0.35); }]], onend: down }); else down();
  }
  // tầng gần nhất ngay dưới chân mèo (thả ở đâu thì đáp ở đó, không rơi thẳng xuống đáy)
  function landLevel(py) { for (let k = nLevels() - 1; k > 0; k--) if (levelY(k) >= py - catH() * 0.45) return k; return 0; }      // nới gần nửa thân mèo: thả hơi thấp hơn kệ vẫn lên được kệ
  function fallTo(k) {
    cel = null; cat.floor = k; if (k) { cat.shelfY = levelY(k); cat.shelfHold = now_() + rnd(20000, 40000); }
    cat.mode = 'fall'; cat.pose = 'held'; cat.clip = null; cat.clipEl = null; cat.onend = null; cat.move = null; cat.jump = null; cat.zoom = false;
    cat.fall = { vy: 250, y: k ? cat.shelfY : HV() }; cat.py = Math.min(cat.py, cat.fall.y); show(posesImg.held);
  }

  // ---------- Vòng lặp ----------
  // Cỡ mèo trong giờ nghỉ: đủ to để thu hút nhưng không che hết màn hình làm việc
  // nhỏ hơn 10% so với bản 2.x; khung hẹp thì không quá 45% bề ngang
  const EXT_K = MODE === 'ext' ? 0.9 : 1;
  const PLAY = () => (NAP ? 0.228 : MODE === 'ext' ? Math.min(EXT_K * PLAY0(), innerWidth * 0.45 / CAT_LEN) : PLAY0());
  const PLAY0 = () => (SMALL ? (innerWidth > innerHeight ? Math.min(innerWidth * 0.34 / CAT_LEN, innerHeight * 0.42 / FH) : Math.min(innerWidth * 0.58 / CAT_LEN, innerHeight * 0.5 / FH)) : ROAM * 1.5);     // điện thoại dọc: dài ~58% bề ngang; ngang: nhỏ hơn để có chỗ chạy
  function wantScale(vw, vh) {
    if (!blocking || cat.edge !== 0) return ROAM;
    return PLAY();
  }
  function tick(now) {
    const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (NAP && !ptr.inside && !fur.energy && cat.mode === 'idle') setTimeout(() => requestAnimationFrame(tick), 70); else requestAnimationFrame(tick);      // ngủ yên: ~12 lần/giây là đủ, đỡ tốn máy lúc bạn làm việc
    if (!(clips.walk || NAP) || !posesImg.stand || !innerWidth || !innerHeight) return;
    if (!Number.isFinite(cat.u + cat.px + cat.py + cat.scale)) { cat.scale = PLAY(); cat.u = cat.px = innerWidth / 2; cat.py = HV(); cat.edge = cat.floor = cat.angle = 0; cat.jump = null; cat.exit = cat.enter = false; setPose('stand'); }      // phòng hờ: vị trí hỏng thì đưa mèo về giữa
    const vw = innerWidth, vh = HV();
    const visible = blocking || cat.exit;
    catEl.style.display = shadow.style.display = visible ? '' : 'none';
    if (!visible) { moodEl.style.opacity = 0; drawToys(now, dt); return; }
    cat.scale += (wantScale(vw, vh) - cat.scale) * Math.min(1, dt * 2.5);
    if (cat.edge === 0 && !cat.exit && !cat.enter && (cat.mode === 'idle' || (cat.mode === 'clip' && !cat.move))) { const lo = Math.min(catW() * 0.36, vw / 2); cat.u = clamp(cat.u, lo, vw - lo); }
    const W = catW(), H = catH(), speed = SPEED * Math.pow(cat.scale / ROAM, 0.6) * (cat.fast ? 2.2 : 1);
    if (!cat.started) { cat.u = vw / 2; setPose('stand'); }
    if (cat.mode === 'idle' || cat.pose === 'lie') cat.energy = Math.min(100, cat.energy + dt * (cat.pose === 'lie' ? 4 : 1));

    for (const t of treats) {      // bánh rơi xuống sàn, nảy nhẹ
      if (!t.landed) { t.vy += 2400 * dt; t.y += t.vy * dt; if (t.y >= vh - 18) { t.y = vh - 18; t.sq = Math.min(0.42, t.vy / 3200); if (t.vy > 260) { t.vy *= -0.36; t.spin *= -0.5; } else t.landed = true; } }
      t.sv += (-420 * t.sq - 20 * t.sv) * Math.min(dt, 0.033); t.sq += t.sv * Math.min(dt, 0.033);                                  // bẹp rồi nảy lại
      t.rot = t.landed ? t.rot * Math.exp(-dt * 10) : t.rot + t.spin * dt;
      const st = t.landed ? 0 : Math.min(0.16, Math.abs(t.vy) / 9000);
      t.el.style.transform = `translate(${t.x - 23}px,${t.y - 34}px) rotate(${t.rot.toFixed(1)}deg) scale(${(1 + t.sq * 0.8 - st * 0.6).toFixed(3)},${(1 - t.sq + st).toFixed(3)})`;
    }

    cat.idleT += dt;
    const el = cat.clipEl, t = el ? el.currentTime : 0;
    if (cat.turnA) { cat.turnA.t += dt; if (cat.turnA.t >= cat.turnA.dur) cat.turnA = null; }
    if (cat.mode === 'jump') {
      const j = cat.jump; j.t += dt;
      if (j.t >= j.dur) {
        cat.edge = j.to.edge; cat.u = j.to.u; cat.dir = j.to.dir; cat.jump = null; cat.px = j.to.x; cat.py = j.to.y; cat.angle = j.to.a;
        cat.floor = j.to.edge === 0 ? j.to.floor : 0; cat.shelfY = j.to.shelfY;
        if (NAP) napLand(); else if (j.level) { landFx(0.6); setPose('stand'); cat.idleDur = 0.4; } else startWalk();
      }
    } else if (cat.mode === 'walk') {
      const tg = cat.exit || cat.enter ? null : target();
      if (cat.exit) { if (cat.u < -W * 0.6 || cat.u > vw + W * 0.6) { cat.exit = false; setPose('stand'); } }
      else if (cat.enter) { if (Math.abs(vw / 2 - cat.u) < W * 0.3) { cat.enter = false; setPose('stand'); cat.idleDur = 0.1; meow(true); maybeCelebrate(); } }
      else if (tg) {
        if (cat.edge === 0 && wantLevel(tg) !== (cat.floor || 0) && (cat.last.hop || 0) + 2500 < now_()) { setPose('stand'); cat.idleDur = 0; }
        else if (cat.edge === 0) { const dx = tg.x - cat.px; if (Math.abs(dx) < W * (tg.kind === 'treat' ? 0.45 : 0.8)) { setPose('stand'); cat.idleDur = 0; } else if (Math.sign(dx) !== cat.dir) turnTo(Math.sign(dx)); }
        else { cat.wantFloor = true; cat.dir = -upDir(); }
      } else if (!cat.exit && !cat.enter && cat.walkT > cat.walkFor) { cat.walkT = 0; if (cat.edge === 0) setPose('stand'); else cat.walkFor = 3; }
      cat.walkT += dt;
      if (cat.mode === 'walk' && !cat.turnA) {
        if (cat.clipEl) cat.clipEl.playbackRate = cat.fast ? 1.8 : 1;
        const hit = moveAlong(speed * dt, W, vw, vh);
        if (cat.exit || cat.enter) { /* đi tiếp ra/vào màn hình */ }
        else if (hit === 'end') { if (!blocking && !tg && cat.edge === 0 && Math.random() < 0.55) jumpToWall(vw, vh, W, H); else { turnTo(-cat.dir); meow(false); } }
        else if (hit === 'top') turnTo(-cat.dir); else if (hit === 'bottom') jumpToFloor(vw, vh, W, H);
      }
    } else if (cat.mode === 'idle') {
      if (cat.idleT > (cel ? Math.min(0.15, cat.idleDur) : cat.idleDur) && !cat.turnA) decide();
    } else if (cat.mode === 'clip') {
      if (el && t === 0 && !isReady(el) && now_() - cat.clipAt > 5000) { const f = cat.onend; cat.onend = null; cat.move = null; f ? f() : setPose(cat.pose); }      // clip không tải nổi: bỏ qua, đừng đứng hình
      else for (const q of cat.cues) if (!q[2] && t >= q[0]) { q[2] = true; q[1](); }
      if (cat.move) cat.move(t, dt);
      if (cat.clipEl && (cat.clipEl.ended || t >= (cat.clipDur || 0) - 0.03) && !cat.loop) { const f = cat.onend; cat.onend = null; cat.move = null; f ? f() : setPose(cat.pose); }
    } else if (cat.mode === 'fall') {
      if (cat.py >= cat.fall.y - 0.5) { const id = vid('land'), th = cue(id, 'thump', 0.48); play(id, { start: Math.max(0, th - 0.2), rate: 1.2, cues: [[th, () => landFx(1)]], onend: () => { setPose('stand'); cat.idleDur = 0.5; } }); }
    } else if (cat.mode === 'held') {
      const hsec = (now_() - cat.heldSince) / 1000;
      if (hsec > 4 && !A.hiss && !NAP) { A.hiss = true; sfx('hiss', 1); const c = clips.hiss_squirm; if (c) { ensure(c); c.el.loop = true; c.el.currentTime = 0; c.el.play().catch(() => {}); cat.clipEl = c.el; showVideo(c.el, 'held'); } }
    }

    // hướng + nhảy nhẹ khi quay đầu
    let flip = cat.mode === 'held' || cat.mode === 'fall' ? 1 : cat.dir < 0 ? -1 : 1;
    cat.hop = 0;
    if (cat.turnA) { const p = cat.turnA.t / cat.turnA.dur, c = Math.cos(Math.PI * p); flip = cat.turnA.from * (Math.abs(c) < 0.12 ? (c < 0 ? -0.12 : 0.12) : c); cat.hop = -Math.sin(Math.PI * p) * 0.16 * H; }
    cat.flipSign = flip;
    const [tx, ty] = anchor(cat.edge, cat.u, vw, vh), ta = EDGE_ANGLE[cat.edge];
    if (!cat.started) { cat.px = tx; cat.py = ty; cat.angle = ta; cat.started = true; }
    if (cat.mode === 'jump') {
      const j = cat.jump, p = Math.min(1, j.t / j.dur), e = p * p * (3 - 2 * p);
      cat.px = j.from.x + (j.to.x - j.from.x) * e; cat.py = j.from.y + (j.to.y - j.from.y) * e - j.arc * Math.sin(Math.PI * p);
      cat.angle = j.from.a + norm180(j.to.a - j.from.a) * e;
    } else if (cat.mode === 'held') {
      const k = Math.min(1, dt * 14), sway = clamp(ptr.vx * 0.018, -14, 14);
      cat.angle += (sway - cat.angle) * Math.min(1, dt * 8);
      const gx = (GRIP[0] - AX) * cat.scale, gy = (GRIP[1] - FEET) * cat.scale, a = cat.angle * Math.PI / 180;
      const wx = ptr.x - (gx * Math.cos(a) - gy * Math.sin(a)), wy = ptr.y - (gx * Math.sin(a) + gy * Math.cos(a));
      cat.px += (wx - cat.px) * k; cat.py += (wy - cat.py) * k;
    } else if (cat.mode === 'fall') {
      cat.angle += (0 - cat.angle) * Math.min(1, dt * 6);
      cat.fall.vy += 5200 * Math.sqrt(cat.scale / ROAM) * dt; cat.py = Math.min(cat.fall.y, cat.py + cat.fall.vy * dt);
      cat.px += (cat.u - cat.px) * Math.min(1, dt * 8);
    } else {
      const k = Math.min(1, dt * (cat.mode === 'clip' && cat.move ? 30 : 10));
      cat.px += (tx - cat.px) * k; cat.py += (ty - cat.py) * k; cat.angle += norm180(ta - cat.angle) * k;
    }
    catEl.style.transform = `translate(${cat.px}px,${cat.py + cat.hop}px) rotate(${cat.angle}deg) scale(${flip * cat.scale},${cat.scale}) translate(${-AX}px,${-FEET}px)`;

    if (cat.edge === 0 && (!cat.floor || NAP) && cat.mode !== 'held' && cat.mode !== 'jump') {      // bóng dưới chân
      const bw = W * (cat.pose === 'lie' || cat.pose === 'belly' ? 0.95 : 0.75) * (1 + cat.hop / H * 0.6);
      shadow.style.cssText = `opacity:${cat.mode === 'fall' ? 0.15 : 0.32};width:${bw}px;height:${bw * 0.1}px;left:${cat.px - bw / 2}px;top:${cat.py - bw * 0.05 + ((BOTTOM[cat.pose] || FEET) - FEET) * cat.scale}px`;
    } else shadow.style.opacity = 0;
    const [hx, hy] = headScreen();                                             // biểu cảm
    moodEl.style.transform = `translate(${hx}px,${hy - 40 * Math.max(0.8, cat.scale / ROAM * 0.7)}px)`; moodEl.style.opacity = now < moodUntil ? 1 : 0;
    if (posesImg[cat.pose]) posesImg[cat.pose].style.setProperty('--b', 1 + 0.008 * Math.sin(now / 520));
    if (combo.n && now - combo.t > 8000) combo.n = 0;
    if (now - (cat.lastPurrChk || 0) > 300) { cat.lastPurrChk = now; updatePurr(); if (A.purrGain > 1 && now > (A.purrBoostUntil || 0)) { A.purrGain = 1; if (A.purr && A.ac) A.purr.g.gain.setTargetAtTime(1, A.ac.currentTime, 0.8); } }
    drawToys(now, dt);
    touchFx(dt); if (K2.onTick) K2.onTick(dt, now);
    if (blocking) {
      const left = Math.max(0, state.endsAt - Date.now());
      $('#sub').textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
    }
    $('#dbg').textContent = location.hash === '#debug' ? `${cat.mode} ${cat.pose} ${cat.clip || ''} t=${t.toFixed(2)} tool=${tool} s=${cat.scale.toFixed(2)} e=${cat.energy | 0}` : '';
  }

  // ---------- Bàn tay chạm vào lông ----------
  const TF = { k: 0, over: null, chk: 0, sx: 0, sy: 0, vx: 0, vy: 0 };
  function touchFx(dt) {
    const n = now_(), usable = (!GUARD || NAP) && blocking && tool === 'hand' && ptr.inside && cat.mode !== 'held' && cat.mode !== 'fall' && !(press && press.drag);
    const stroking = usable && !!press && !!press.zone;
    if (!usable) TF.over = null;
    else if (n - TF.chk > 60) { TF.chk = n; TF.over = zoneAt(ptr.x, ptr.y, 2); }
    const over = usable && (stroking || (TF.over && !ptr.touch));
    const dx = ptr.x - TF.sx, dy = ptr.y - TF.sy; TF.sx = ptr.x; TF.sy = ptr.y;
    const e = 1 - Math.exp(-dt * 16); TF.vx += (dx / Math.max(dt, 0.004) - TF.vx) * e; TF.vy += (dy / Math.max(dt, 0.004) - TF.vy) * e;
    TF.k += ((over ? (stroking ? 1 : 0.42) : 0) - TF.k) * (1 - Math.exp(-dt * 15));
    const lift = blocking && tool === 'hand' && cat.mode === 'held', shown = over || lift;      // lift: tay nắm gáy mèo
    const body = document.body; if ((body.dataset.hand === '1') !== !!shown) body.dataset.hand = shown ? '1' : '';
    hand.step({ x: ptr.x, y: ptr.y, vx: TF.vx, vy: TF.vy, show: shown, press: stroking || lift, grab: lift, size: clamp(catW() * 0.2, 58, 118) }, dt);
    if (TF.k > 0.02 && over) {
      const [x, y] = screenToFrame(ptr.x, ptr.y), [x0, y0] = screenToFrame(ptr.x - dx, ptr.y - dy);
      fur.step({ x, y, dx: clamp(x - x0, -90, 90), dy: clamp(y - y0, -90, 90), k: TF.k, press: stroking ? 1 : 0.15 }, dt, 104);
    } else if (fur.energy) fur.step(null, dt, 104);
    const v = curLayer && curLayer.tagName === 'VIDEO', c = v && clips[cat.clip];
    fur.draw(curLayer, { zoom: c && c.el === curLayer ? c.zoom : 1, breathe: v ? 1 : 1 + 0.008 * Math.sin(n / 520) }, dt, cat.scale);
  }

  // ---------- Vẽ laser + cần câu ----------
  const dot = $('#laser'), wandEl = $('#wand');
  const wand = KTouch.Wand(wandEl);
  function drawToys(now, dt) {
    const showLaser = tool === 'laser' && ptr.inside && (!ptr.touch || now - ptr.t < 6000);
    dot.style.display = showLaser ? 'block' : 'none';
    if (showLaser) {
      const jit = now < toyHide ? 6 : 0;
      dot.style.transform = `translate(${ptr.x + (jit ? rnd(-jit, jit) : 0)}px,${ptr.y + (jit ? rnd(-jit, jit) : 0)}px)`;
    }
    const showWand = tool === 'feather' && ptr.inside;
    wandEl.style.display = showWand ? 'block' : 'none';
    if (showWand) {
      wand.step(ptr.x, ptr.y, SMALL ? 0.74 : 1, dt, now);
      const sp = Math.hypot(ptr.vx, ptr.vy);
      if (sp > 700) sfx(pick(['rustle1', 'rustle2']), Math.min(0.9, sp / 2500), 1, 350);
    } else wand.init = false;
    ptr.vx *= 0.9; ptr.vy *= 0.9;
  }

  // ---------- Chuột / chạm ----------
  let press = null;
  // Mất tín hiệu nhả (nhả ngoài cửa sổ, đổi cửa sổ, hệ thống hủy chạm…): thả mèo xuống nhẹ nhàng, không bao giờ để dính tay
  function letGo() { press = null; ptr.down = false; ptr.vx = ptr.vy = 0; if (cat.mode === 'held') endDrag(); }
  addEventListener('pointermove', (e) => {
    if (press && e.pointerId !== press.id) return;       // ngón tay thứ hai: bỏ qua
    if ((press || cat.mode === 'held') && (press ? e.pointerType !== 'touch' && !(e.buttons & 1) : true)) { ptr.x = e.clientX; ptr.y = e.clientY; letGo(); }
    const n = now_(), dtp = Math.max(1, n - (ptr.pt || n));
    ptr.vx = (e.clientX - ptr.x) / dtp * 500 + ptr.vx * 0.5; ptr.vy = (e.clientY - ptr.y) / dtp * 500 + ptr.vy * 0.5; ptr.pt = n;
    const ddist = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y);
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = n; ptr.inside = true; ptr.touch = e.pointerType === 'touch';
    if (press) { press.trail.push([e.timeStamp, e.clientY]); while (press.trail.length > 1 && e.timeStamp - press.trail[0][0] > 140) press.trail.shift(); }
    if (press && !press.drag && press.zone) {
      const mx = e.clientX - press.x, my = e.clientY - press.y, far = Math.hypot(mx, my);
      if (tool !== 'hand') { if (press.zone !== 'head' && far > 12) { press.drag = true; startDrag(); } }
      else {
        // vuốt dọc thân là xoa; kéo lên (hoặc giữ yên một lúc rồi kéo) là xách mèo lên
        if (!press.moved && far > 10) { press.moved = true; press.lift = (NAP || press.zone !== 'head') && (my < -Math.abs(mx) * 0.9 || (press.rest && e.timeStamp - press.t0 > 480)); }
        if (NAP ? press.lift || Math.abs(my) > catH() * 0.4 || Math.abs(mx) > catW() * 0.6 : press.zone !== 'head' && (press.lift || my < -catH() * 0.55)) { press.drag = true; startDrag(); }
        else if (press.moved) {
          press.stroke += ddist;
          if (press.stroke > 90 * Math.max(0.8, cat.scale / ROAM * 0.5)) { press.stroke = 0; if (zoneAt(e.clientX, e.clientY, 3)) petAt(e.clientX, e.clientY, true); }
        }
      }
    }
    if (tool === 'hand' && !press && n - (cat.lastCur || 0) > 50) {
      cat.lastCur = n; TF.chk = n; TF.over = zoneAt(e.clientX, e.clientY, 2);
    }
    if (tool === 'hand' && !press && !ptr.touch && TF.over && blocking && (!GUARD || NAP) && cat.mode !== 'held') hoverPet(e.clientX, e.clientY, ddist);
  });
  addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') ptr.inside = false; });
  document.addEventListener('mouseleave', () => { ptr.inside = false; });
  addEventListener('pointerdown', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.inside = true; ptr.t = now_(); ptr.down = true; ptr.touch = e.pointerType === 'touch';
    if ((GUARD && !NAP) || e.target.closest('#assist, #extBar, #napBox')) return;
    if (e.pointerType !== 'touch' && e.button !== 0) return;      // chỉ nút trái mới vuốt và nhấc mèo
    if (press && e.pointerId !== press.id && e.pointerType === 'touch' && !e.isPrimary) return;
    if (cat.mode === 'held') { letGo(); return; }        // đang dính tay mà bấm: thả ra
    ptr.jab = now_();
    const z = zoneAt(e.clientX, e.clientY, ptr.touch ? 3 : 1);
    if (z) cel = null;                                   // chạm vào mèo: bỏ qua màn ăn mừng
    if (tool === 'treat' && !z) { dropTreat(e.clientX, e.clientY); return; }
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, zone: z, drag: false, stroke: 0, moved: false, t0: e.timeStamp, trail: [[e.timeStamp, e.clientY]] };
    // giữ yên nửa giây: đếm bằng nhịp ngắn để lúc máy kẹt không bị tính nhầm là đang giữ
    const mine = press; let beats = 0; const hold = setInterval(() => { if (press !== mine || mine.moved) clearInterval(hold); else if (++beats >= 8) { mine.rest = true; clearInterval(hold); } }, 60);
  });
  addEventListener('pointerup', (e) => {
    if (press && e.pointerId !== press.id) return;
    ptr.down = false; if (!press) { if (cat.mode === 'held') letGo(); return; } const p = press; press = null;
    // hất lên: đo quãng ngón tay đi trong ~140ms cuối theo giờ của sự kiện (không phụ thuộc máy đang chậm hay nhanh)
    const a = p.trail.find((v) => e.timeStamp - v[0] <= 140), dt = a ? e.timeStamp - a[0] : 0, dy = a ? e.clientY - a[1] : 0;
    // hoặc cả cú chạm rất ngắn mà đi lên xa (máy bận làm các điểm vuốt tới trễ, lệch vận tốc cuối)
    const flick = (dt >= 16 && dy < -45 && dy / dt * 1000 < -800) || (e.timeStamp - p.t0 < 450 && e.clientY - p.y < -120);
    // máy bận có thể gộp hết các điểm di chuyển: chỉ nhận chạm + nhả, vẫn phải tính là một cú hất
    if (!NAP && !p.drag && p.zone && tool === 'hand' && flick) { startDrag(); p.drag = true; }
    if (p.drag) { ptr.x = e.clientX; ptr.y = e.clientY; return endDrag(flick); }
    if (p.moved && tool === 'hand') return;                   // vừa vuốt xong
    if (p.zone && (tool === 'hand' || tool === 'treat' || cat.pose === 'lie' || cat.pose === 'belly')) touchCat(e.clientX, e.clientY, p.zone);
  });
  addEventListener('pointercancel', (e) => { if (!press || e.pointerId === press.id) letGo(); });
  addEventListener('blur', () => { if (press) letGo(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
  addEventListener('contextmenu', (e) => { e.preventDefault(); if (tool !== 'hand') setTool('hand'); });

  // ---------- UI ----------
  function setTool(t) {
    cel = null; tool = t; document.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === t));
    document.body.dataset.tool = t;
    cat.wantFloor = t === 'laser' || t === 'feather'; cat.noticed = false;
    if (t === 'feather') hurry(); else if (cat.mode === 'idle') cat.idleT = cat.idleDur;
  }
  document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; const m = { 1: 'hand', 2: 'feather' }[e.key]; if (m) setTool(m); });

  // ---------- Nút nổi kiểu AssistiveTouch ----------
  const assist = $('#assist'), fab = $('#fab'), menu = $('#menu'), FS = 60;
  let fabPos; try { fabPos = JSON.parse(localStorage.getItem('kitten2-fab')); } catch (_) {}
  fabPos = fabPos || { side: 1, y: 0.55 };
  let awakeT = 0, openT = 0;
  const wake = () => { assist.classList.add('awake'); clearTimeout(awakeT); awakeT = setTimeout(() => assist.classList.remove('awake'), 3000); };
  const closeLater = (ms) => { clearTimeout(openT); openT = setTimeout(() => assist.classList.remove('open'), ms); };
  function placeFab(x, y) {
    if (x === undefined) { x = fabPos.side ? innerWidth - FS - 8 : 8; y = Math.max(8, Math.min(fabPos.y * innerHeight, innerHeight - FS - 8)); }
    assist.style.transform = `translate(${x}px,${y}px)`;
    menu.style.left = fabPos.side ? 'auto' : (FS + 8) + 'px'; menu.style.right = fabPos.side ? '10px' : 'auto';
  }
  placeFab(); addEventListener('resize', () => placeFab());
  let fdrag = null;
  fab.addEventListener('pointerdown', (ev) => { fdrag = { x: ev.clientX, y: ev.clientY, moved: false }; fab.setPointerCapture(ev.pointerId); wake(); });
  fab.addEventListener('pointermove', (ev) => {
    if (!fdrag) return;
    if (!fdrag.moved && Math.hypot(ev.clientX - fdrag.x, ev.clientY - fdrag.y) > 6) { fdrag.moved = true; assist.classList.add('drag'); assist.classList.remove('open'); }
    if (fdrag.moved) placeFab(Math.max(0, Math.min(ev.clientX - FS / 2, innerWidth - FS)), Math.max(0, Math.min(ev.clientY - FS / 2, innerHeight - FS)));
  });
  fab.addEventListener('pointerup', (ev) => {
    const d = fdrag; fdrag = null; if (!d) return;
    if (d.moved) { assist.classList.remove('drag'); fabPos = { side: ev.clientX > innerWidth / 2 ? 1 : 0, y: Math.max(0, Math.min(ev.clientY - FS / 2, innerHeight - FS)) / innerHeight }; placeFab(); try { localStorage.setItem('kitten2-fab', JSON.stringify(fabPos)); } catch (_) {} wake(); }
    else { assist.classList.toggle('open'); wake(); closeLater(6000); }
  });
  menu.addEventListener('click', () => { wake(); closeLater(2500); });
  $('#treatBtn').addEventListener('click', () => {
    if (!blocking) return;
    const W = catW(), x = clamp(cat.px + (cat.dir || 1) * W * rnd(0.44, 0.6), 50, innerWidth - 50);
    dropTreat(x, Math.max(40, (cat.floor ? cat.shelfY : HV()) - catH() * 1.4));
  });
  assist.addEventListener('pointerenter', wake);

  // Cửa sổ trong suốt trên desktop: chuột xuyên qua, chỉ bắt chuột khi trỏ vào mèo / nút nổi / đang dùng cần câu
  const native = window.kittenNative; let ignoring = null;
  function setIgnore(v) { if (native && ignoring !== v) { ignoring = v; native.setIgnore(v); } }
  if (MODE === 'overlay') {
    setIgnore(true);
    const grab = (x, y, el) => !!((el && el.closest && el.closest('#assist')) || (blocking && tool === 'feather') || press || cat.mode === 'held' || (blocking && zoneAt(x, y, 2)));
    addEventListener('pointermove', (ev) => setIgnore(!grab(ev.clientX, ev.clientY, ev.target)), true);
    // lúc chuột đang xuyên qua, cửa sổ không nhận sự kiện chuột: tiến trình chính gửi vị trí con trỏ ~25 lần/giây
    if (native && native.onCursor) native.onCursor((x, y) => { if (ignoring && grab(x, y, document.elementFromPoint(x, y))) setIgnore(false); });
  }

  // Lớp phủ Android: báo cho dịch vụ native chỗ nào cần nhận chạm (mèo, nút 🐾), còn lại chạm xuyên xuống app bên dưới
  const droid = window.kittenAndroid;
  if (MODE === 'overlay' && droid) {
    // Cửa sổ native chỉ to bằng vùng này (rõ nét 100%, phần còn lại của màn hình không bị che).
    // Giữ nguyên cửa sổ khi mèo còn nằm trong, tránh dời cửa sổ liên tục.
    let lastHits = null, cur = null, lastUi = '';
    const toastEl = $('#toast');
    addEventListener('resize', () => { lastHits = null; cur = null; });
    assist.style.display = 'none';      // nút 🐾 + menu do native vẽ (có thể nằm xa mèo)
    document.documentElement.classList.add('droid');      // bỏ mặt nạ mép video (tốn GPU mỗi khung hình)
    let boxP = null, boxT = 0;
    const need = () => {
      const n0 = now_(); if (n0 - boxT > 250) { boxT = n0; boxP = probeCat(); }      // đọc điểm ảnh video tốn CPU: 4 lần/giây là đủ, đã có lề an toàn
      const f = boxP || { x0: 80, x1: 1264, y0: 0, y1: 768 };
      const pts = [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1]].map(([x, y]) => frameToScreen(x, y));
      if (cat.jump) pts.push([cat.jump.to.x - catW() * 0.6, cat.jump.to.y - catH() * 1.2], [cat.jump.to.x + catW() * 0.6, cat.jump.to.y], [cat.jump.from.x, cat.jump.from.y - cat.jump.arc - catH()]);
      if (cat.mode === 'fall') pts.push([cat.px, cat.fall.y]);
      for (const t of treats) pts.push([t.x - 30, t.y - 40], [t.x + 30, innerHeight]);
      const xs = pts.map((v) => v[0]), ys = pts.map((v) => v[1]);
      let l = Math.min(...xs) - 36, t = Math.min(...ys) - 72, r = Math.max(...xs) + 36, b = Math.max(...ys) + 20;
      if (toastEl.classList.contains('on')) { const q = toastEl.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
      return [Math.max(0, l), Math.max(0, t), Math.min(innerWidth, r), Math.min(innerHeight, b)];
    };
    setInterval(() => {
      const on = blocking || cat.exit;
      if (on) toastEl.style.top = Math.max(8, Math.min(innerHeight - 60, headScreen()[1] - 110)) + 'px';
      let s = '';
      if ((blocking && tool === 'feather') || cat.mode === 'held' || (press && press.moved)) { s = 'all'; cur = null; }
      else if (on && catEl.style.display !== 'none') {
        const n = need();
        if (n[2] <= n[0] || n[3] <= n[1]) {      // mèo đang ở ngoài mép: giữ ô nhỏ để WebView vẫn chạy khung hình, nếu không mèo sẽ đứng hình luôn
          const x = clamp(cat.px, 0, innerWidth - 24), y = clamp(cat.py - 24, 0, innerHeight - 24);
          s = `${x.toFixed(0)},${y.toFixed(0)},24,24`; cur = null;
        } else {
          const inside = cur && n[0] >= cur[0] && n[1] >= cur[1] && n[2] <= cur[2] && n[3] <= cur[3];
          const area = (v) => (v[2] - v[0]) * (v[3] - v[1]);
          if (!inside || area(cur) > area(n) * 1.5) cur = [Math.max(0, n[0] - 28), Math.max(0, n[1] - 28), Math.min(innerWidth, n[2] + 28), Math.min(innerHeight, n[3] + 28)];
          s = [cur[0], cur[1], cur[2] - cur[0], cur[3] - cur[1]].map((v) => v.toFixed(0)).join(',');
        }
      } else cur = null;
      if (s !== lastHits) { lastHits = s; droid.hits(s); }
      const left = blocking ? Math.max(0, state.endsAt - Date.now()) : -1;
      const ui = [tool, treatsLeft, left < 0 ? '' : `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`];
      if (ui.join() !== lastUi) { lastUi = ui.join(); droid.ui(ui[0], ui[1], ui[2]); }
    }, 50);
  }

  // Xoay màn hình: tính lại tầng, giữ vị trí tương đối, mèo đáp xuống cạnh dưới mới
  let sizeW = innerWidth, sizeH = innerHeight;
  let sizeTimer = 0, oldLevels = nLevels();
  addEventListener('resize', () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(onSize, 180); });      // chờ xoay xong: Android báo vài kích thước trung gian
  function onSize() {
    if (NAP) return;      // nap.js tự đặt lại chỗ nằm
    const w = innerWidth, h = innerHeight; if (!w || !h || (w === sizeW && h === sizeH)) return;      // khung tạm về 0 (bị ẩn): giữ cỡ cũ, nếu không sẽ chia cho 0
    const rotated = (w > h) !== (sizeW > sizeH), rx = w / sizeW, oldN = oldLevels, oldF = cat.floor || 0; sizeW = w; sizeH = h;
    for (const t of treats) { t.x = clamp(t.x * rx, 40, w - 40); t.landed = false; }
    if (!cat.started || !(blocking || cat.exit)) { oldLevels = nLevels(); return; }
    if (blocking) cat.scale = PLAY();
    oldLevels = nLevels();
    cat.u *= rx; cat.px *= rx;
    if (cat.exit || cat.enter) { cat.py = HV(); return; }
    const lo = Math.min(catW() * 0.36, w / 2); cat.u = clamp(cat.u, lo, w - lo);
    if (cat.mode === 'held') return;
    cat.px = clamp(cat.px, lo, w - lo);
    if (!rotated) { if (cat.jump) { cat.jump = null; setPose('stand'); } cat.floor = clamp(cat.floor || 0, 0, nLevels() - 1); if (cat.floor) cat.shelfY = levelY(cat.floor); return; }
    cat.edge = 0; cat.angle = 0; cat.turnA = null;
    const k = clamp(Math.round(oldF / Math.max(1, oldN - 1) * (nLevels() - 1)), 0, nLevels() - 1), y = k ? levelY(k) : HV();
    cat.px = cat.u; cat.py = y - catH() * 0.35; fallTo(k);
  }

  function applyState(s) {
    state = s; if (GUARD) { blocking = true; if (A.master) A.master.gain.value = state.volume; return; }
    const should = s.phase === 'break';
    if (should && !blocking) {
      blocking = true; dim.classList.add('on'); bubble.classList.add('on'); document.body.classList.add('blocking'); if (state.music) musicOn(true); meow(true);
      session = { pets: 0, catches: 0, treats: 0, belly: 0 }; treatsLeft = 3; renderTreat(); cat.wantFloor = true;
      // mèo chạy từ mép màn hình vào giữa
      const fromLeft = Math.random() < 0.5; cat.exit = false; cat.enter = true; cat.edge = 0; cat.floor = 0; cat.angle = 0; cat.turnA = null; cat.jump = null;
      cat.scale = PLAY();
      cat.u = fromLeft ? -catW() * 0.5 : innerWidth + catW() * 0.5; cat.px = cat.u; cat.py = HV(); cat.dir = fromLeft ? 1 : -1; cat.started = true;
      startWalk(cat.dir, true);
    }
    if (!should && blocking) {
      cel = null; blocking = false; cat.enter = false; cat.exit = true; treats.splice(0).forEach((t) => t.el.remove());
      if (cat.mode === 'held' || cat.mode === 'fall') { document.body.classList.remove('dragging'); cat.mode = 'idle'; }
      cat.pose = 'stand'; startWalk(cat.u < innerWidth / 2 ? -1 : 1, true); dim.classList.remove('on'); bubble.classList.remove('on'); document.body.classList.remove('blocking'); musicOn(false);
      toast(tr(`Giờ nghỉ: xoa đầu ${session.pets} · bắt được ${session.catches} · ăn ${session.treats} bánh`, `This break: ${session.pets} pets · ${session.catches} catches · ${session.treats} treats`), 6000);
    }
    if (!state.music) musicOn(false); else if (blocking) musicOn(true);
    if (A.master) A.master.gain.value = state.volume;
  }
  S.on(applyState); applyState(state); renderBond(); renderTreat();
  addEventListener('pointerdown', () => audio(), { capture: true });
  addEventListener('keydown', () => audio(), { capture: true });

  window.K2 = { letGo, get dir() { return DIR; }, frameToScreen, headScreen, feetScreen, catW, catH, floor: HV, sparkle, landFx, mood, toast, meow, vid, cue, dust, PLAY, purr, startWalk, levelUp, zoneAt, probeCat, napSpot, MOUTH, leave() { ptr.inside = false; }, get pressing() { return !!press; }, get celebrating() { return !!cel; }, maybeCelebrate, refillTreats: () => { treatsLeft = 3; renderTreat(); }, get ignoring() { return ignoring; }, get session() { return session; }, hopLevel, cat, clips, variants, play, setPose, setTool, ACT, get tool() { return tool; }, sfx, hearts, probeCat, zoneAt, ptr, wand, fur, handfx: hand, treats, dropTreat, turnTo, bond, target };
  K2.loaded = loadAll(); K2.loaded.then(() => { requestAnimationFrame(tick); setTimeout(() => { probeRaw(); fur.warm(posesImg.stand); }, 400); }).catch((e) => { $('#loading').textContent = 'Lỗi tải clip: ' + e.message; });
})();
