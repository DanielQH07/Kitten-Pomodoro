// Trạng thái Pomodoro (window.KS) cho engine.js. Script ngoài (không inline) để chạy được cả trong extension Chrome (CSP của MV3).
(() => {
  const MODE = document.documentElement.dataset.mode, q = new URLSearchParams(location.search);
  const $ = (s) => document.querySelector(s);
  const fmt = (ms) => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');

  if (MODE === 'ext') {
    // Extension "mèo canh trang web": thời điểm mèo rời đi (until) và cài đặt nằm trong chrome.storage.local,
    // content script truyền giá trị đầu qua URL để engine đọc được ngay (storage là bất đồng bộ).
    const HARD = 5, ls = [], json = (k) => { try { return JSON.parse(q.get(k) || '{}'); } catch (_) { return {}; } };
    if (q.get('guard')) document.documentElement.dataset.guard = q.get('guard');
    window.KS_focus = json('focus'); window.KS_bondInit = json('bond');
// chơi với mèo: gom lại rồi báo background bù khúc mờ mỗi giây một lần
    let fix = 0; window.KS_repair = (sec) => { if (window.K2 && K2.bond.debt > 0) fix += sec; };
    setInterval(() => { if (!fix) return; const sec = fix; fix = 0; try { chrome.runtime.sendMessage({ k2: 'focus', op: 'repair', sec }).catch(() => {}); } catch (_) {} }, 1000);
    const data = { phase: 'idle', endsAt: 0, volume: Number(q.get('vol') || 0.6), music: q.get('music') !== '0', hard: q.get('hard') === '1', catOn: true };
    const apply = (until) => { data.endsAt = until || 0; data.phase = data.endsAt > Date.now() ? 'break' : 'idle'; };
    const emit = () => ls.forEach((f) => f({ ...data }));
    apply(Number(q.get('until')));
    const leave = () => chrome.storage.local.set({ until: Date.now() });
    window.KS = { get: () => ({ ...data }), on: (f) => ls.push(f), set: (o) => { Object.assign(data, o); emit(); }, skipBreak: leave };
    window.KS_bond = () => {};
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== 'local') return;
      if (ch.focus) { window.KS_focus = ch.focus.newValue || {}; dispatchEvent(new Event('ks-focus')); }
      if (ch.bond && window.K2 && ch.bond.newValue) { const lv = K2.bond.lv; Object.assign(K2.bond, ch.bond.newValue); dispatchEvent(new Event('ks-bond')); if (K2.bond.lv > lv && !document.documentElement.dataset.guard) KFireworks.claim(K2.bond.lv, lv, K2.levelUp); }
      if (ch.until) apply(ch.until.newValue);
      for (const k of ['volume', 'music', 'hard']) if (ch[k]) data[k] = ch[k].newValue;
      emit();
    });
    for (const el of document.querySelectorAll('[data-en]')) el.textContent = tr(el.textContent, el.dataset.en);
    $('#fab').setAttribute('aria-label', tr('Công cụ của mèo', 'Cat tools'));
    const shoo = $('#shoo'), left = $('#extLeft');
    const need = () => { if (!data.hard || !window.K2) return 0; const s = K2.session; return Math.max(0, HARD - (s.pets + s.catches + s.treats)); };
    shoo.onclick = () => { if (!need()) leave(); };
    // nút đuổi mèo để kín: bấm đồng hồ mới hiện, tự ẩn lại sau 6 giây
    const pill = $('#extPill'); let hideT = 0;
    const openShoo = (on) => { shoo.hidden = !on; pill.setAttribute('aria-expanded', on); clearTimeout(hideT); if (on) hideT = setTimeout(() => openShoo(false), 6000); };
    pill.setAttribute('aria-label', tr('Thời gian mèo còn ở lại. Bấm để đuổi mèo', 'Time left with the cat. Press to shoo it'));
    pill.onclick = () => openShoo(shoo.hidden); ls.push((s) => { if (s.phase !== 'break') openShoo(false); });
    setInterval(() => {
      const l = Math.max(0, data.endsAt - Date.now());
      if (data.phase === 'break' && l === 0) { data.phase = 'idle'; emit(); }
      left.textContent = fmt(l);
      const debt = window.K2 ? K2.bond.debt : 0; $('#extDebt').hidden = !(debt > 0); $('#extDebtT').textContent = '−' + fmt(debt * 1000);      // khúc mờ còn lại, vơi dần khi chơi
      const n = need(); shoo.disabled = n > 0;
      shoo.textContent = n ? tr(`Chơi với mèo thêm ${n} lần mới đuổi được`, `Play with the cat ${n} more time${n > 1 ? 's' : ''} first`) : tr('Đuổi mèo', 'Shoo the cat');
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
  // ---------- Chuỗi Pomodoro: mốc 2 / 4 / 8 phiên, mèo ăn mừng ở giờ nghỉ ngay sau đó ----------
  const SKEY = 'kitten2-streak', CKEY = 'kitten2-celebrate';
  const dayOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const readStreak = () => { try { return { n: 0, last: 0, day: '', ...JSON.parse(localStorage.getItem(SKEY) || '{}') }; } catch (_) { return { n: 0, last: 0, day: '' }; } };
  const tierOf = (n) => (n % 8 === 0 ? 3 : n % 4 === 0 ? 2 : n === 2 ? 1 : 0);
  const renderStreak = () => {
    const el = $('#streak'); if (!el) return;
    const s = readStreak(), n = s.day === dayOf(Date.now()) ? s.n : 0, on = n ? ((n - 1) % 4) + 1 : 0;
    el.innerHTML = [0, 1, 2, 3].map((i) => `<img src="assets/ic-paw.webp" alt=""${i < on ? '' : ' class="off"'}>`).join('') + `<span>Chuỗi hôm nay: ${n}</span>`;
  };
  window.KS_streak = {
    // at: lúc phiên làm việc kết thúc. App và dịch vụ nền Android có thể cùng báo một phiên nên bỏ qua báo trùng
    complete(at) {
      const s = readStreak(); if (!at || at < s.last + 90000) return;
      const gap = (data.workMin + data.breakMin) * 60000 + 30 * 60000;
      const n = s.day === dayOf(at) && at - s.last <= gap ? s.n + 1 : 1, tier = tierOf(n);
      try {
        localStorage.setItem(SKEY, JSON.stringify({ n, last: at, day: dayOf(at) }));
        if (tier) localStorage.setItem(CKEY, JSON.stringify({ tier, n, at }));
      } catch (_) {}
      renderStreak();
    },
    take() {     // lấy màn ăn mừng đang chờ (chỉ dùng một lần, quá giờ nghỉ thì bỏ)
      let c = null; try { c = JSON.parse(localStorage.getItem(CKEY) || 'null'); localStorage.removeItem(CKEY); } catch (_) {}
      return c && Date.now() - c.at < data.breakMin * 60000 ? c : null;
    },
    reset() { try { localStorage.removeItem(SKEY); localStorage.removeItem(CKEY); } catch (_) {} renderStreak(); },
  };
  if (OWN && q.get('count') === '1') KS_streak.complete(Number(q.get('at')));
  renderStreak(); addEventListener('storage', (ev) => { if (ev.key === SKEY) renderStreak(); });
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
    else OV.schedule({ breakAt: data.phase === 'work' ? data.endsAt : data.endsAt - data.breakMin * 60000, workMin: data.workMin, breakMin: data.breakMin, count: data.phase === 'work' }).catch(() => {});
  }
  if (OV) {
    const row = $('#ovRow'), btn = $('#ovBtn'); row.hidden = false;
    const label = () => { btn.textContent = ovOn() ? 'Đang bật ✓' : 'Bật'; btn.classList.toggle('sec', ovOn()); };
    // nhớ việc đã bấm Bật qua lần tải lại (Android có thể tạo lại trang khi quay về từ Cài đặt)
    const asked = () => localStorage.getItem('kitten2-ov-ask') === '1';
    const SNOOZE = 'kitten2-ov-snooze', sheet = $('#ovSheet');
    // thẻ mời: 'ask' (lần đầu) | 'stuck' (đã sang Cài đặt mà chưa bật được, thường do "cài đặt bị hạn chế") | 'done'
    const showSheet = (kind, sdk) => {
      const T = {
        ask: ['Cho mèo ra màn hình chính?', '<p>Cấp quyền <b style="display:inline;font-size:inherit">Hiển thị trên ứng dụng khác</b> để tới giờ nghỉ mèo đi ra ngay trên màn hình bạn đang dùng.</p>', 'Để sau', 'Bật ngay'],
        stuck: ['Chưa bật được quyền', sdk >= 33 ? '<p>Nếu công tắc bị mờ, Android đang chặn vì app cài từ file APK:</p><ol><li>Bấm <b style="display:inline;font-size:inherit">Mở cài đặt app</b></li><li>Chọn dấu ⋮ ở góc trên bên phải</li><li>Chọn <b style="display:inline;font-size:inherit">Cho phép cài đặt bị hạn chế</b></li><li>Quay lại đây, bấm Bật lại</li></ol>' : '<p>Hãy gạt bật cho Kitten Pomodoro trong trang cài đặt rồi quay lại app.</p>', 'Để sau', sdk >= 33 ? 'Mở cài đặt app' : 'Bật lại'],
        done: ['Xong rồi', '<p>Tới giờ nghỉ, mèo sẽ ra ngoài màn hình chính.</p>', '', 'OK'],
      }[kind];
      $('#ovTitle').textContent = T[0]; $('#ovBody').innerHTML = T[1];
      const later = $('#ovLater'), go = $('#ovGo'); later.textContent = T[2]; later.hidden = !T[2]; go.textContent = T[3];
      later.onclick = () => { localStorage.removeItem('kitten2-ov-ask'); localStorage.setItem(SNOOZE, String(Date.now() + 3 * 864e5)); sheet.hidden = true; };
      go.onclick = () => {
        if (kind === 'done') { sheet.hidden = true; return; }
        localStorage.setItem('kitten2-ov-ask', '1');
        if (kind === 'stuck' && sdk >= 33) { sheet.dataset.kind = 'settings'; OV.openAppSettings(); } else OV.requestPermission();
      };
      sheet.dataset.kind = kind; sheet.hidden = false;
    };
    const check = async () => {
      const { canDraw, sdk } = await OV.status();
      if (canDraw && asked()) { localStorage.removeItem('kitten2-ov-ask'); localStorage.setItem('kitten2-ov', '1'); localStorage.setItem('kitten2-ov-done', '1'); ovSync(); location.reload(); return; }
      if (!canDraw && ovOn()) { localStorage.removeItem('kitten2-ov'); location.reload(); return; }
      if (canDraw) { sheet.hidden = true; if (localStorage.getItem('kitten2-ov-done')) { localStorage.removeItem('kitten2-ov-done'); showSheet('done', sdk); } return; }
      if (asked()) { if (sheet.dataset.kind === 'settings') showSheet('ask', sdk); else showSheet('stuck', sdk); }
      else if (Date.now() > Number(localStorage.getItem(SNOOZE) || 0)) showSheet('ask', sdk);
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
  $('#start').onclick = () => phase('work'); $('#stop').onclick = () => { KS_streak.reset(); set({ phase: 'idle', endsAt: 0 }); }; $('#test').onclick = () => phase('break');
  setInterval(() => {
    const left = Math.max(0, data.endsAt - Date.now());
    $('#time').textContent = data.phase === 'idle' ? '--:--' : String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
    $('#phase').textContent = { idle: 'Đang rảnh', work: 'Đang làm việc', break: 'Đang nghỉ với mèo' }[data.phase];
    if (MODE !== 'overlay' && data.phase !== 'idle' && left === 0) { if (data.phase === 'work') KS_streak.complete(data.endsAt); phase(data.phase === 'work' ? 'break' : 'work'); }
    if (OWN && data.phase === 'break' && left === 0) set({ phase: 'idle' });
  }, 300);
  if (q.get('tool')) addEventListener('load', () => document.querySelector(`[data-tool="${q.get('tool')}"]`).click());
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
// Khung vừa tạo có thể còn 0×0 (trang nặng như YouTube): engine tính cỡ mèo và vị trí theo khung nên phải chờ có kích thước thật
if (document.documentElement.dataset.mode !== 'panel') (function start() {
  if (!innerWidth || !innerHeight) { setTimeout(start, 50); return; }
  for (const f of ['touch.js', 'fireworks.js', 'engine.js', ...(document.documentElement.dataset.guard ? [document.documentElement.dataset.guard === 'nap' ? 'nap.js' : 'guard.js'] : [])]) { const s = document.createElement('script'); s.src = f; s.async = false; document.body.appendChild(s); }
})();
