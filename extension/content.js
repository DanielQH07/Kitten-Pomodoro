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
  const DEF = { appearMin: 15, stayMin: 5, hard: false, sites: Object.keys(SITES), custom: '', volume: 0.6, music: true, counter: 0, until: 0 };
  let cfg = { ...DEF }, frame = null, gone = 0, forced = false;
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
  const catOn = () => cfg.until > Date.now() && (forced || !!target(cfg) || (cfg.hard && !!frame && !gone));      // mèo khó đuổi: bỏ chọn trang giữa chừng không làm mèo đi

  function show() {
    clearTimeout(gone); gone = 0;
    if (frame) { frame.style.pointerEvents = 'auto'; quiet(); return; }
    const u = new URL(chrome.runtime.getURL('kitten/index.html'));
    u.search = new URLSearchParams({ mode: 'ext', until: cfg.until, vol: cfg.volume, music: cfg.music ? 1 : 0, hard: cfg.hard ? 1 : 0 });
    frame = document.createElement('iframe');
    frame.src = u.href; frame.allow = 'autoplay'; frame.setAttribute('allowtransparency', 'true'); frame.tabIndex = 0;
    frame.style.cssText = 'position:fixed!important;top:0!important;left:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;border:0!important;margin:0!important;'
      + 'z-index:2147483647!important;background:transparent!important;color-scheme:normal!important;display:block!important;pointer-events:auto!important';
    document.documentElement.appendChild(frame);
    frame.addEventListener('load', () => frame && frame.focus());
    quiet();
  }
  // ---------- Giữ trang yên khi mèo đang ở đây ----------
  // Video toàn màn hình nằm ở lớp trên cùng của trình duyệt, che mất mèo: phải thoát ra.
  const unFull = () => { if (frame && !gone && document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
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
    if (!frame || gone) return; unFull(); media(document, []).forEach(hush); }
  document.addEventListener('fullscreenchange', unFull);
  document.addEventListener('play', (e) => { if (frame && !gone && e.target instanceof HTMLMediaElement) hush(e.target); }, true);      // trang tự phát bài kế tiếp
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
    sync();
  });
  chrome.runtime.onMessage.addListener((m) => { if (m && m.k2 === 'call') { forced = true; cfg.until = Math.max(cfg.until || 0, m.until || 0); sync(); } });
  document.addEventListener('visibilitychange', sync);

  // đếm giờ: chỉ tab đang hiển thị, cửa sổ đang dùng, trang nằm trong danh sách
  const timer = setInterval(() => {
    if (!alive()) { clearInterval(timer); return; }
    if (document.visibilityState !== 'visible' || !document.hasFocus()) return;
    if (cfg.until > Date.now()) { sync(); return; }
    if (!target(cfg)) return;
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
