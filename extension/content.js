// Kitten Pomodoro – mèo canh lướt web.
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
      line = line.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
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
  const catOn = () => cfg.until > Date.now() && (forced || !!target(cfg));

  function show() {
    clearTimeout(gone); gone = 0;
    if (frame) { frame.style.pointerEvents = 'auto'; return; }
    const u = new URL(chrome.runtime.getURL('kitten/index.html'));
    u.search = new URLSearchParams({ mode: 'ext', until: cfg.until, vol: cfg.volume, music: cfg.music ? 1 : 0, hard: cfg.hard ? 1 : 0 });
    frame = document.createElement('iframe');
    frame.src = u.href; frame.allow = 'autoplay'; frame.setAttribute('allowtransparency', 'true'); frame.tabIndex = 0;
    frame.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;border:0!important;margin:0!important;'
      + 'z-index:2147483647!important;background:transparent!important;color-scheme:normal!important;display:block!important;pointer-events:auto!important';
    document.documentElement.appendChild(frame);
    frame.addEventListener('load', () => frame && frame.focus());
    for (const m of document.querySelectorAll('video, audio')) try { if (!m.paused) m.pause(); } catch (_) {}   // giờ nghỉ: dừng video đang xem
  }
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
    for (const k in ch) cfg[k] = ch[k].newValue;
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
      let counter = (c.counter || 0) + TICK, until = c.until || 0;
      if (counter >= (c.appearMin || DEF.appearMin) * 60) { counter = 0; until = Date.now() + (c.stayMin || DEF.stayMin) * 60000; }
      ST.set({ counter, usage, until });
    });
  }, TICK * 1000);
})();
