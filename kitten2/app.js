// Trạng thái Pomodoro (window.KS) cho engine.js. Script ngoài (không inline) để chạy được cả trong extension Chrome (CSP của MV3).
(() => {
  const MODE = document.documentElement.dataset.mode, q = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s);
  const fmt = (ms) => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');

  if (MODE === 'ext') {
    // Extension "mèo canh trang web": thời điểm mèo rời đi (until) và cài đặt nằm trong chrome.storage.local,
    // content script truyền giá trị đầu qua URL để engine đọc được ngay (storage là bất đồng bộ).
    const HARD = 5, ls = [];
    const data = { phase: 'idle', endsAt: 0, volume: Number(q.get('vol') || 0.6), music: q.get('music') !== '0', hard: q.get('hard') === '1', catOn: true };
    const apply = (until) => { data.endsAt = until || 0; data.phase = data.endsAt > Date.now() ? 'break' : 'idle'; };
    const emit = () => ls.forEach((f) => f({ ...data }));
    apply(Number(q.get('until')));
    const leave = () => chrome.storage.local.set({ until: Date.now() });
    window.KS = { get: () => ({ ...data }), on: (f) => ls.push(f), set: (o) => { Object.assign(data, o); emit(); }, skipBreak: leave };
    window.KS_bond = () => {};
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== 'local') return;
      if (ch.until) apply(ch.until.newValue);
      for (const k of ['volume', 'music', 'hard']) if (ch[k]) data[k] = ch[k].newValue;
      emit();
    });
    const shoo = $('#shoo'), left = $('#extLeft');
    const need = () => { if (!data.hard || !window.K2) return 0; const s = K2.session; return Math.max(0, HARD - (s.pets + s.catches + s.treats)); };
    shoo.onclick = () => { if (!need()) leave(); };
    setInterval(() => {
      const l = Math.max(0, data.endsAt - Date.now());
      if (data.phase === 'break' && l === 0) { data.phase = 'idle'; emit(); }
      left.textContent = fmt(l);
      const n = need(); shoo.disabled = n > 0;
      shoo.textContent = n ? `Chơi với mèo thêm ${n} lần mới đuổi được` : 'Đuổi mèo 👋';
    }, 300);
    return;
  }

  // Pomodoro tối giản (localStorage): bản web, cửa sổ cài đặt + cửa sổ mèo (desktop), app Android
  const KEY = 'kitten2-state', D = { phase: 'idle', endsAt: 0, workMin: 25, breakMin: 5, catOn: true, volume: 0.6, music: true };
  let data; try { data = { ...D, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { data = { ...D }; }
  const ls = [];
  if (q.has('break')) { data.phase = 'break'; data.endsAt = Date.now() + 5 * 60000; }
  const OWN = MODE === 'overlay' && q.has('until');      // lớp phủ Android: tự giữ giờ nghỉ, không ghi đè trạng thái của app
  if (OWN) { data.phase = 'break'; data.endsAt = Number(q.get('until')); }
  const save = () => { if (OWN) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };
  const set = (o) => { Object.assign(data, o); save(); ls.forEach((f) => f({ ...data })); };
  const phase = (p) => set({ phase: p, endsAt: Date.now() + (p === 'work' ? data.workMin : data.breakMin) * 60000 });
  window.KS = { get: () => ({ ...data }), on: (f) => ls.push(f), set, skipBreak: () => phase('work') };
  for (const k of ['workMin', 'breakMin']) { $('#' + k).value = data[k]; $('#' + k).onchange = () => set({ [k]: Number($('#' + k).value) }); }
  $('#volume').value = data.volume; $('#volume').oninput = () => set({ volume: Number($('#volume').value) });
  const mus = () => { $('#music').classList.toggle('sec', !data.music); $('#music').style.opacity = data.music ? 1 : .5; };
  $('#music').onclick = () => { set({ music: !data.music }); mus(); }; mus();
  addEventListener('storage', (ev) => {        // đồng bộ giữa cửa sổ cài đặt và cửa sổ mèo (desktop)
    if (ev.key !== KEY || !ev.newValue || OWN) return;
    try { data = { ...data, ...JSON.parse(ev.newValue) }; } catch (_) { return; }
    for (const k of ['workMin', 'breakMin']) $('#' + k).value = data[k]; $('#volume').value = data.volume; mus();
    ls.forEach((f) => f({ ...data }));
  });
  const renderBondPanel = () => {
    let b = {}; try { b = JSON.parse(localStorage.getItem('kitten2-bond') || '{}'); } catch (_) {}
    const xp = b.xp || 0, l = Math.floor(Math.sqrt(xp / 8)) + 1, a = 8 * (l - 1) ** 2, n = 8 * l * l;
    $('#pLv').textContent = 'Lv ' + l; $('#pXp').textContent = `${xp} / ${n} điểm`; $('#pBar').style.width = Math.round(100 * (xp - a) / (n - a)) + '%';
  };
  renderBondPanel(); addEventListener('storage', (ev) => { if (ev.key === 'kitten2-bond') renderBondPanel(); }); window.KS_bond = renderBondPanel;
  // ---------- Android: mèo ra ngoài màn hình (lớp phủ hệ thống, plugin KittenOverlay) ----------
  const C = window.Capacitor, OV = MODE !== 'overlay' && C && C.isNativePlatform && C.isNativePlatform() ? (C.registerPlugin ? C.registerPlugin('KittenOverlay') : C.Plugins.KittenOverlay) : null;
  const ovOn = () => { try { return localStorage.getItem('kitten2-ov') === '1'; } catch (_) { return false; } };
  function ovSync() {
    if (!OV || !ovOn()) return;
    if (data.phase === 'idle') OV.stop().catch(() => {});
    else OV.schedule({ breakAt: data.phase === 'work' ? data.endsAt : data.endsAt - data.breakMin * 60000, workMin: data.workMin, breakMin: data.breakMin }).catch(() => {});
  }
  if (OV) {
    const row = $('#ovRow'), btn = $('#ovBtn'); row.hidden = false;
    const label = () => { btn.textContent = ovOn() ? 'Đang bật ✓' : 'Bật'; btn.classList.toggle('sec', ovOn()); };
    // nhớ việc đã bấm Bật qua lần tải lại (Android có thể tạo lại trang khi quay về từ Cài đặt)
    const asked = () => localStorage.getItem('kitten2-ov-ask') === '1';
    const check = async () => {
      const { canDraw } = await OV.status();
      if (canDraw && asked()) { localStorage.removeItem('kitten2-ov-ask'); localStorage.setItem('kitten2-ov', '1'); ovSync(); location.reload(); }
      if (!canDraw && ovOn()) { localStorage.removeItem('kitten2-ov'); location.reload(); }
    };
    btn.onclick = async () => {
      if (ovOn()) { localStorage.removeItem('kitten2-ov'); await OV.stop().catch(() => {}); location.reload(); return; }
      const { canDraw } = await OV.status();
      if (canDraw) { localStorage.setItem('kitten2-ov', '1'); ovSync(); location.reload(); } else { localStorage.setItem('kitten2-ov-ask', '1'); OV.requestPermission(); }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check().catch(() => {}); });
    label(); check().catch(() => {}); ovSync(); ls.push(ovSync);
    $('#test').addEventListener('click', () => { if (ovOn()) setTimeout(() => OV.home().catch(() => {}), 400); });
  }
  $('#start').onclick = () => phase('work'); $('#stop').onclick = () => set({ phase: 'idle', endsAt: 0 }); $('#test').onclick = () => phase('break');
  setInterval(() => {
    const left = Math.max(0, data.endsAt - Date.now());
    $('#time').textContent = data.phase === 'idle' ? '--:--' : String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
    $('#phase').textContent = { idle: 'Đang rảnh', work: 'Đang làm việc', break: 'Đang nghỉ với mèo' }[data.phase];
    if (MODE !== 'overlay' && data.phase !== 'idle' && left === 0) phase(data.phase === 'work' ? 'break' : 'work');
    if (OWN && data.phase === 'break' && left === 0) set({ phase: 'idle' });
  }, 300);
  if (q.get('tool')) addEventListener('load', () => document.querySelector(`[data-tool="${q.get('tool')}"]`).click());
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
if (document.documentElement.dataset.mode !== 'panel') { const s = document.createElement('script'); s.src = 'engine.js'; document.body.appendChild(s); }
