// Kitten Playbreak – mèo canh lướt web.
// Đếm thời gian bạn ở trên các trang đã chọn (chỉ khi tab đang mở và cửa sổ đang được dùng).
// Đủ số phút thì mèo xuất hiện, phủ lên trang trong vài phút: xoa đầu, câu lông, cho ăn, hoặc đuổi mèo đi.
(() => {
  if (window.top !== window || window.__kittenGate) return;
  window.__kittenGate = true;
  const ST = chrome.storage.local, TICK = 5;
  const SITES = {
    facebook: ['facebook.com'], youtube: ['youtube.com'], shorts: ['youtube.com/shorts'], tiktok: ['tiktok.com'],
    instagram: ['instagram.com'], x: ['x.com', 'twitter.com'], reddit: ['reddit.com'], threads: ['threads.net', 'threads.com'],
  };
  const DEF = { appearMin: 15, stayMin: 5, hard: false, sites: Object.keys(SITES), custom: '', cat: '', volume: 0.6, music: true, counter: 0, until: 0, focus: KF.DEF, bond: null, corner: true, remind: true };
  let cfg = { ...DEF }, frame = null, gone = 0, forced = false, leaving = null, g = null;      // g: đang bị mèo canh bắt quả tang
  const alive = () => { try { return !!chrome.runtime.id; } catch (_) { return false; } };

  // 'facebook.com' | 'youtube.com/shorts' | 'example.com/abc' ... khớp với trang hiện tại
  function entries(c) {
    const out = (c.sites || []).flatMap((k) => SITES[k] || []);
    for (let line of String(c.custom || '').split(/[\n,]/)) {
      line = line.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/:\d+/, '').replace(/\/+$/, '');
      if (line) out.push(line);
    }
    return out;
  }
  function target(c) {
    const host = location.hostname.toLowerCase().replace(/^www\./, ''), path = location.pathname.toLowerCase();
    for (const e of entries(c)) {
      const k = e.indexOf('/'), h = k < 0 ? e : e.slice(0, k), p = k < 0 ? '' : e.slice(k);
      if ((host === h || host.endsWith('.' + h)) && (!p || path === p || path.startsWith(p + '/'))) return h;
    }
    return null;
  }
  const resting = () => cfg.focus.phase === 'break' && Date.now() < cfg.focus.endsAt;      // giờ nghỉ: lướt tự do, mèo chỉ tới khi được gọi
  const catOn = () => !KF.active(cfg.focus, Date.now()) && cfg.until > Date.now() && (forced || (!!target(cfg) && !resting()) || (cfg.hard && !!frame && !gone));      // mèo khó đuổi: bỏ chọn trang giữa chừng không làm mèo đi

  function mkFrame(params) {
    const u = new URL(chrome.runtime.getURL('kitten/index.html'));
    u.search = new URLSearchParams({ mode: 'ext', cat: cfg.cat || '', vol: cfg.volume, bond: JSON.stringify(KF.bond(cfg.bond)), ...params });
    const el = document.createElement('iframe');
    el.src = u.href; el.allow = 'autoplay'; el.setAttribute('allowtransparency', 'true'); el.tabIndex = 0;
    el.style.cssText = 'position:fixed!important;top:0!important;left:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;border:0!important;margin:0!important;'
      + 'z-index:2147483647!important;background:transparent!important;color-scheme:normal!important;display:block!important;pointer-events:auto!important';
    document.documentElement.appendChild(el);
    return el;
  }
  function show() {
    clearTimeout(gone); gone = 0; if (leaving) { leaving.remove(); leaving = null; }
    if (frame) { frame.style.pointerEvents = 'auto'; quiet(); return; }
    frame = mkFrame({ until: cfg.until, music: cfg.music ? 1 : 0, hard: cfg.hard ? 1 : 0 });
    frame.addEventListener('load', () => frame && frame.focus());
    quiet();
  }
  // ---------- Giữ trang yên khi mèo đang ở đây ----------
  // Video toàn màn hình nằm ở lớp trên cùng của trình duyệt, che mất mèo: phải thoát ra.
  const covered = () => (!!frame && !gone) || (!!g && g.eat);
  const unFull = () => { if (covered() && document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  // Không đụng tới luồng trực tiếp từ camera/micro (đang gọi video)
  const hush = (m) => { try { if (!m.paused && !(m.srcObject instanceof MediaStream)) m.pause(); } catch (_) {} };
  const rootOf = (el) => { try { return chrome.dom && chrome.dom.openOrClosedShadowRoot ? chrome.dom.openOrClosedShadowRoot(el) : el.shadowRoot; } catch (_) { return null; } };
  function media(root, out) {      // tìm cả trong shadow DOM (Reddit và vài trang khác giấu trình phát ở đó)
    for (const el of root.querySelectorAll('*')) {
      if (el instanceof HTMLMediaElement) out.push(el);
      else if (el instanceof HTMLElement) { const s = rootOf(el); if (s) media(s, out); }
    }
    return out;
  }
  function quiet() {
    if (frame && !alive()) { frame.remove(); frame = null; }      // extension vừa cập nhật / bị gỡ: đừng để khung mèo kẹt lại trên trang
    if (g && !alive()) { g.frame.remove(); g = null; }
    if (!covered()) return; unFull(); media(document, []).forEach(hush); }
  document.addEventListener('fullscreenchange', unFull);
  document.addEventListener('play', (e) => { if (covered() && e.target instanceof HTMLMediaElement) hush(e.target); }, true);      // trang tự phát bài kế tiếp
  setInterval(quiet, 1500);
  function hide() {
    if (!frame || gone) return;
    frame.style.pointerEvents = 'none';          // trả lại trang ngay, khung chờ mèo đi ra rồi mới gỡ
    gone = setTimeout(() => { gone = 0; if (frame && !catOn()) { frame.remove(); frame = null; } }, 9000);
  }
  function sync() {
    if (!alive()) return;
    if (!catOn()) { forced = false; hide(); return; }
    if (document.visibilityState === 'visible' || frame) show();
  }

  ST.get(DEF, (c) => { cfg = { ...DEF, ...c }; sync(); });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local') return;
    for (const k in ch) cfg[k] = ch[k].newValue === undefined ? DEF[k] : ch[k].newValue;
    if (ch.until && forced && cfg.until <= Date.now()) forced = false;
    guard(); sync(); corner();
  });
  chrome.runtime.onMessage.addListener((m) => { if (m && m.k2 === 'call') { forced = true; cfg.until = Math.max(cfg.until || 0, m.until || 0); sync(); } });
  document.addEventListener('visibilitychange', () => { sync(); guard(); corner(); });

  // ---------- Đang trong phiên tập trung mà mở trang này: mèo dậy ăn con trỏ ----------
  const WARN = 3500, DRAIN_AFTER = 10000, DRAIN_EVERY = 5000, FAIL_AFTER = 60000, STEP = 500;      // tính từ lúc con trỏ đã bị ăn
  const mouse = { x: innerWidth / 2, y: innerHeight * 0.4 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { capture: true, passive: true });
  const tell = (op) => { try { chrome.runtime.sendMessage({ k2: 'focus', op }).catch(() => {}); } catch (_) {} };
  // Con trỏ chữ còn ở thanh địa chỉ thì trang không có tiêu điểm dù bạn đang nhìn nó: hỏi thêm background xem cửa sổ này có đang được dùng không
  let inUse = false, asked = 0;
  function here() {
    if (document.visibilityState !== 'visible') return (inUse = false);
    if (document.hasFocus()) return (inUse = true);
    if (Date.now() - asked > 900) { asked = Date.now(); try { chrome.runtime.sendMessage({ k2: 'focus', op: 'inuse' }).then((v) => { inUse = !!v; }).catch(() => {}); } catch (_) {} }
    return inUse;
  }
  function hunt() {
    if (!g || g.eat) return;
    g.eat = true; g.frame.style.setProperty('pointer-events', 'auto', 'important'); g.frame.focus(); quiet();
    g.frame.contentWindow.postMessage({ k2: 'hunt', x: mouse.x, y: mouse.y }, chrome.runtime.getURL('').slice(0, -1));
  }
  function begin() {
    if (leaving) { leaving.remove(); leaving = null; }
    const warn = !cfg.focus.strikes;            // lần đầu trong phiên chỉ hé mắt cảnh cáo, trang vẫn dùng được
    if (frame) { clearTimeout(gone); gone = 0; frame.remove(); frame = null; }
    const el = mkFrame({ guard: warn ? 'warn' : 'hunt', x: Math.round(mouse.x), y: Math.round(mouse.y), focus: JSON.stringify(cfg.focus) }), me = g = { frame: el, eat: !warn, ms: 0, drained: 0 };
    if (warn) el.style.setProperty('pointer-events', 'none', 'important'); else quiet();
    el.addEventListener('load', () => { if (g !== me) return; if (warn) g.timer = setTimeout(hunt, WARN); else el.focus(); });
    tell('strike');
  }
  function drop(slow) {      // trả trang lại. slow: còn ở trên trang (xin phép, hết phiên) nên để mèo nhả con trỏ rồi mới gỡ
    if (!g) return; const el = g.frame; clearTimeout(g.timer); g = null;
    if (!slow) return el.remove();
    el.style.setProperty('pointer-events', 'none', 'important'); leaving = el; setTimeout(() => { el.remove(); if (leaving === el) leaving = null; }, 6800);
  }
  function guard() {
    if (!alive()) return;
    if (!KF.guarding(cfg.focus, Date.now()) || !target(cfg)) { if (g) drop(g.eat && !catOn()); return; }
    if (document.visibilityState !== 'visible') { if (g) { if (g.eat) tell('left'); drop(false); } return; }      // đổi tab: con trỏ về ngay
    if (!g) { if (here()) begin(); return; }
    if (!g.eat || !here() || (!g.done && (g.wait = (g.wait || 0) + STEP) < 25000)) return;              // đang dùng cửa sổ khác: không trừ điểm
    g.ms += STEP;
    if (g.ms >= FAIL_AFTER) { g.ms = -1e9; tell('fail'); } else if (g.ms >= DRAIN_AFTER + g.drained * DRAIN_EVERY) { g.drained++; tell('drain'); }
  }
  addEventListener('message', (e) => { if (g && e.source === g.frame.contentWindow && e.data && e.data.k2 === 'eaten') g.done = true; });      // máy chậm: đừng trừ điểm khi mèo còn đang đuổi
  setInterval(() => { guard(); corner(); }, STEP);

  // ---------- Mèo nằm ngủ ở góc trang làm việc, cho vuốt; giờ nghỉ thì mời chơi ----------
  let nap = null, napT = 0;      // không bao giờ hiện hai con mèo: chờ con đang rời đi gỡ xong (leaving, frame)
  function corner() {
    if (!alive()) { if (nap) { nap.remove(); nap = null; } return; }
    const now = Date.now(), f = cfg.focus || {}, turning = f.phase === 'focus' && now >= f.endsAt && now - f.endsAt < 8000;      // vừa hết giờ, chờ background chuyển sang nghỉ: mèo ở yên, đừng chớp mất
    const on = cfg.corner !== false && !g && !catOn() && !frame && !leaving && (resting() || ((KF.active(cfg.focus, now) || turning) && !target(cfg)));
    const hidden = document.visibilityState !== 'visible';
    if (!on || hidden) {      // tab bị ẩn: gỡ sau 10 giây cho nhẹ máy, quay lại ngay thì mèo vẫn ở đó
      if (nap && !on) { nap.remove(); nap = null; } else if (nap && !napT) napT = setTimeout(() => { napT = 0; if (nap && document.visibilityState !== 'visible') { nap.remove(); nap = null; } }, 10000);
      return;
    }
    clearTimeout(napT); napT = 0;
    if (nap) return;
    nap = mkFrame({ guard: 'nap', focus: JSON.stringify(cfg.focus) }); nap.tabIndex = -1; mask = null; grip = false; hot(false);
  }
  // Khung mèo phủ cả trang nhưng để chuột xuyên qua; chỉ nhận chuột khi con trỏ nằm đúng trên thân mèo (mask do nap.js gửi)
  let mask = null;
  const hot = (on) => nap.style.setProperty('pointer-events', on ? 'auto' : 'none', 'important');
  let grip = false;      // đang nhấn trên mèo
  function touchNap(e) {
    if (nap && grip && !(e.buttons & 1)) { grip = false; nap.contentWindow.postMessage({ k2: 'nap-drop' }, '*'); }      // trang nhận lại chuột mà không còn nhấn: cú nhả đã lạc mất
    if (!nap || !mask || (e.type === 'pointermove' && e.buttons)) return;      // đang bôi đen chữ hay kéo đồ: đừng chen vào
    const i = Math.floor((e.clientX - mask.x) / mask.s), j = Math.floor((e.clientY - mask.y) / mask.s);
    if (i >= 0 && j >= 0 && i < mask.w && j < mask.h && mask.bits[j * mask.w + i] === '1') hot(true);
  }
  for (const t of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(t, touchNap, { capture: true, passive: true });
  addEventListener('message', (e) => {
    if (!nap || e.source !== nap.contentWindow || !e.data) return;
    if (e.data.k2 === 'nap-mask') mask = e.data;
    else if (e.data.k2 === 'nap-on') { grip = true; hot(true); }
    else if (e.data.k2 === 'nap-free') grip = false;
    else if (e.data.k2 === 'nap-off') { if (!grip) hot(false); }
    else if (e.data.k2 === 'nap-play' && resting()) { forced = true; ST.set({ until: cfg.focus.endsAt }); }      // chỉ chơi ở tab này
  });
  addEventListener('pagehide', () => { if (g) { if (g.eat) tell('left'); drop(false); } });
  // khóa cuộn trang phía dưới; không đụng phím tắt trình duyệt
  const SCROLL = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);
  addEventListener('keydown', (e) => { if (g && g.eat && SCROLL.has(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  for (const t of ['wheel', 'touchmove']) addEventListener(t, (e) => { if (g && g.eat) e.preventDefault(); }, { capture: true, passive: false });

  // đếm giờ: chỉ tab đang hiển thị, cửa sổ đang dùng, trang nằm trong danh sách
  const timer = setInterval(() => {
    if (!alive()) { clearInterval(timer); return; }
    if (document.visibilityState !== 'visible' || !document.hasFocus()) return;
    if (cfg.until > Date.now()) { sync(); return; }
    if (cfg.remind === false || !target(cfg) || KF.active(cfg.focus, Date.now()) || resting()) return;      // phiên tập trung và giờ nghỉ của nó không tính vào giờ lướt
    ST.get(['counter', 'usage', 'until', 'appearMin', 'stayMin'], (c) => {
      if (!alive() || (c.until || 0) > Date.now()) return;
      const host = target(cfg); if (!host) return;
      const today = new Date().toLocaleDateString('sv');
      const usage = c.usage && c.usage.date === today ? c.usage : { date: today, sec: {} };
      usage.sec[host] = (usage.sec[host] || 0) + TICK;
      let counter = (c.usage && c.usage.date === today ? c.counter || 0 : 0) + TICK, until = c.until || 0;
      if (counter >= (c.appearMin || DEF.appearMin) * 60) { counter = 0; until = Date.now() + (c.stayMin || DEF.stayMin) * 60000; }
      ST.set({ counter, usage, until });
    });
  }, TICK * 1000);
})();
