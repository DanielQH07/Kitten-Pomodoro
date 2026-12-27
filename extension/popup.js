// Bảng cài đặt của extension: tự lưu vào chrome.storage.local (content script đọc cùng chỗ)
const ST = chrome.storage.local, $ = (s) => document.querySelector(s);
const t = (k, ...a) => chrome.i18n.getMessage(k, a.map(String));
document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll('[data-i]')) el.textContent = t(el.dataset.i);
for (const el of document.querySelectorAll('[data-l]')) el.ariaLabel = t(el.dataset.l);
const NAMES = { facebook: 'Facebook', youtube: 'YouTube', shorts: 'YT Shorts', tiktok: 'TikTok', instagram: 'Instagram', x: 'X', reddit: 'Reddit', threads: 'Threads' };
const DEF = { appearMin: 15, stayMin: 5, hard: false, sites: Object.keys(NAMES), custom: '', cat: '', volume: 0.6, music: true, counter: 0, until: 0, usage: null, focusMin: 25, focus: KF.DEF, bond: null, corner: true, remind: true };
let cfg = { ...DEF }, saidT = 0, lv = 1, known = false;
const UNLOCK_LV = 5;      // tổng 5 giờ tập trung, xem STEPS trong focus.js

const save = (o) => { Object.assign(cfg, o); ST.set(o); say(t('saved')); };
function say(text, ms = 1400) { $('#msg').textContent = text; clearTimeout(saidT); if (ms) saidT = setTimeout(() => ($('#msg').textContent = ''), ms); }
const mins = (s) => (s < 60 ? t('sec', s) : t('min', Math.round(s / 60)));

function render() {
  $('#focusMin').value = cfg.focusMin; $('#appearMin').value = cfg.appearMin; $('#stayMin').value = cfg.stayMin; $('#hard').checked = !!cfg.hard;
  $('#custom').value = cfg.custom || ''; $('#volume').value = cfg.volume; $('#music').checked = !!cfg.music;
  for (const el of document.querySelectorAll('#sites input')) el.checked = cfg.sites.includes(el.value);
  $('#remind').checked = cfg.remind !== false;
  face();
  status(); perms(); cornerView();
}
function status() {
  const now = Date.now();
  focusView(now);
  const here = cfg.until > now, locked = here && !!cfg.hard;
  const f = cfg.focus || KF.DEF, busy = f.phase === 'focus' || f.phase === 'paused';
  $('#call').hidden = $('#how').hidden = busy;      // đang tập trung: gọn bảng
  $('#free').hidden = cfg.remind === false;
  $('#next').textContent = f.phase === 'focus' ? t('napping') : f.phase === 'paused' ? t('pausedT') : f.phase === 'break' ? t('breakT') : here ? t('here', t('min', Math.ceil((cfg.until - now) / 60000))) : t('tag');
  for (const el of document.querySelectorAll('#hard, #remind, #custom, #add, #sites input')) el.disabled = locked;      // mèo khó đuổi: không lách bằng bảng cài đặt
  $('#lock').textContent = locked ? t('locked') : '';
  const today = new Date().toLocaleDateString('sv'), u = cfg.usage && cfg.usage.date === today ? cfg.usage.sec : {};
  const top = Object.entries(u).sort((a, b) => b[1] - a[1]).slice(0, 4);
  $('#usage').textContent = top.length ? t('today', top.map(([h, s]) => `${h} ${mins(s)}`).join(' · ')) : t('todayNone');
}
const span = (s) => {      // 5400 -> "1 giờ 30 phút"
  const m = Math.round(Math.abs(s) / 60), h = Math.floor(m / 60);
  return [h && t('hour', h), (m % 60 || !h) && t('min', m % 60)].filter(Boolean).join(' ');
};
function bond() {
  let old = 0; try { old = JSON.parse(localStorage.getItem('kitten2-bond') || '{}').xp || 0; localStorage.removeItem('kitten2-bond'); } catch (_) {}
  const b = KF.bond(cfg.bond, old), v = KF.view(b);
  if (old || (cfg.bond && cfg.bond.v !== 3)) { cfg.bond = b; ST.set({ bond: b }); }      // bản 2.x tính bằng xp: giữ nguyên cấp đã đạt
  if (b.lv !== lv || !known) KFireworks.claim(b.lv, known ? lv : b.lv, () => KFireworks.launch({ big: b.lv === UNLOCK_LV, z: 50 }), !/focus|paused/.test((cfg.focus || {}).phase)); known = true;
  lv = b.lv; face();
  $('#lv').textContent = 'Lv ' + lv; $('#xp').textContent = v.max ? span(b.sec) : t('pts', (v.net < 0 ? '−' : '') + span(v.net), span(v.next));
  $('#xpBar').style.width = v.pink + '%'; $('#xpFade').style.width = v.fade + '%';
  $('#bondHow').textContent = b.debt > 0 ? t('debtT', span(b.debt)) : v.max ? t('maxT') : t('bondHow', lv + 1);
}

$('#sites').innerHTML = Object.entries(NAMES).map(([k, v]) => `<label class="chip"><input type="checkbox" value="${k}"><span>${v}</span></label>`).join('');
$('#sites').addEventListener('change', () => save({ sites: [...document.querySelectorAll('#sites input:checked')].map((e) => e.value) }));
const num = (id, lo, hi) => $('#' + id).addEventListener('change', (e) => { const v = Math.max(lo, Math.min(hi, Math.round(Number(e.target.value) || DEF[id]))); e.target.value = v; save({ [id]: v }); });
num('focusMin', 1, 120); num('appearMin', 1, 240); num('stayMin', 1, 60);
for (const b of document.querySelectorAll('[data-step]')) b.onclick = () => {      // − / +: 5 phút một nấc (1 -> 5 -> 10...), giờ nghỉ 1 phút một nấc
  const el = $('#' + b.dataset.step), by = Number(b.dataset.by), v = Number(el.value) || 0, n = Math.abs(by);
  el.value = by > 0 ? Math.floor(v / n) * n + n : Math.ceil(v / n) * n - n;
  if (Number(el.value) < 1) el.value = 1;
  el.dispatchEvent(new Event('change'));
};
// ---------- Phiên tập trung: background.js giữ đồng hồ, bảng này chỉ gửi lệnh và hiển thị ----------
const send = (op) => chrome.runtime.sendMessage({ k2: 'focus', op, min: cfg.focusMin }).catch(() => {});
function focusView(now) {
  const f = cfg.focus || KF.DEF, ph = f.phase, run = ph !== 'idle', left = Math.max(0, ph === 'paused' ? f.left : f.endsAt - now), s = Math.ceil(left / 1000);
  $('#fLen').hidden = run; $('#clock').hidden = !run;
  $('#clock').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  $('#fStart').hidden = ph === 'focus' || ph === 'break'; $('#fStart').textContent = ph === 'paused' ? t('resume') : t('startF', cfg.focusMin);
  $('#fPause').hidden = ph !== 'focus'; $('#fStop').hidden = !run;
  const n = KF.today(f, now), today = n ? t('doneToday', n) : '';
  $('#fNote').textContent = ph === 'focus' || ph === 'paused' ? f.lost ? t('lostT', Math.round(f.lost / 60)) : t('onLine', span(KF.earned(f))) : ph === 'break' ? t('breakHint') : f.last === 'failed' ? t('failedT') : f.last === 'missed' ? t('missedT') : today;
  const nap = ph === 'focus', v = $('#nap');
  if (document.body.classList.contains('nap') !== nap) {
    document.body.classList.toggle('nap', nap);
    if (nap) { v.src = `kitten/clips/${cfg.cat === 'tabby' && lv >= UNLOCK_LV ? 'tabby/' : ''}sleep.webm`; v.play().catch(() => {}); } else v.pause();
  }
}
$('#fStart').onclick = () => send((cfg.focus || {}).phase === 'paused' ? 'resume' : 'start');
$('#fPause').onclick = () => send('pause'); $('#fStop').onclick = () => send('stop');
// Mèo nằm góc: cần Chrome cho phép chạy ở mọi trang, hỏi đúng lúc bật
const EVERY = { origins: ['http://*/*', 'https://*/*'] };
const cornerView = async () => { const ok = await chrome.permissions.contains(EVERY); $('#cornerAsk').hidden = ok; $('#corner').checked = cfg.corner !== false && ok; };
$('#corner').onchange = (e) => {
  const on = e.target.checked; save({ corner: on });      // lưu trước: hộp hỏi quyền có thể đóng bảng này
  if (on) chrome.permissions.request(EVERY).then(cornerView, cornerView);
};
$('#remind').onchange = (e) => { save({ remind: e.target.checked, counter: 0 }); status(); };
$('#hard').onchange = (e) => save({ hard: e.target.checked });
// ---------- Trang tự thêm: Chrome hỏi quyền riêng cho từng trang ----------
const lines = (text) => String(text || '').split(/[\n,]/).map((l) => l.trim()).filter(Boolean);
const hostOf = (l) => { const h = l.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/:?#]/)[0]; return /^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(h) ? h : null; };
const org = (h) => `*://*.${h}/*`;
async function perms() {
  const text = $('#custom').value, bad = lines(text).filter((l) => !hostOf(l)), miss = [];
  for (const h of new Set(lines(text).map(hostOf).filter(Boolean))) if (!await chrome.permissions.contains({ origins: [org(h)] })) miss.push(h);
  if ($('#custom').value !== text) return;      // đã gõ tiếp trong lúc chờ
  $('#perm').textContent = [bad.length && t('badSite', bad.join(', ')), miss.length && t('needPerm', miss.join(', '))].filter(Boolean).join(' · ');
  $('#add').hidden = !miss.length && text === (cfg.custom || '');
}
$('#custom').addEventListener('input', perms);
$('#custom').addEventListener('change', (e) => { save({ custom: e.target.value }); perms(); });      // lưu ngay kể cả khi chưa cấp quyền
$('#add').onclick = () => {
  // Lưu trước: hộp hỏi quyền có thể làm bảng này đóng lại, background.js sẽ làm nốt khi được cấp quyền
  const custom = $('#custom').value, origins = [...new Set(lines(custom).map(hostOf).filter(Boolean))].map(org);
  save({ custom });
  if (origins.length) chrome.permissions.request({ origins }).then(perms).catch(perms); else perms();
};
// ---------- Chọn mèo: chỉ hiện khi gói có kèm mèo thứ hai ----------
function face() {
  const cat = hasTabby && lv >= UNLOCK_LV && cfg.cat === 'tabby' ? 'tabby' : '';
  $('#tabbyLbl').textContent = lv >= UNLOCK_LV ? t('catTabby') : t('catLocked', UNLOCK_LV);
  document.querySelector('[name=cat][value=tabby]').disabled = lv < UNLOCK_LV;
  $('#face').src = `kitten/clips/${cat && cat + '/'}pose_sit_front.webp`;
  for (const el of document.querySelectorAll('[name=cat]')) el.checked = el.value === cat;
}
let hasTabby = false;
fetch('kitten/clips/tabby/clips.json').then((r) => { hasTabby = r.ok; $('#catPick').hidden = !r.ok; if (r.ok) $('#tabbyImg').src = 'kitten/clips/tabby/pose_sit_front.webp'; face(); }).catch(() => {});
for (const el of document.querySelectorAll('[name=cat]')) el.onchange = () => { save({ cat: el.value }); face(); };

$('#volume').oninput = (e) => save({ volume: Number(e.target.value) });
$('#music').onchange = (e) => save({ music: e.target.checked });

$('#call').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:/.test(tab.url || '')) { say(t('needPage'), 3500); return; }
  const until = cfg.focus.phase === 'break' ? cfg.focus.endsAt : Date.now() + cfg.stayMin * 60000; ST.set({ until, counter: 0 });
  try { await chrome.tabs.sendMessage(tab.id, { k2: 'call', until }); }
  catch (_) {      // tab mở trước khi cài extension: chưa có content script
    try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['focus.js', 'content.js'] }); await chrome.tabs.sendMessage(tab.id, { k2: 'call', until }); }
    catch (e) { say(t('callFail'), 3500); return; }
  }
  window.close();
};

ST.get(DEF, (c) => { cfg = { ...DEF, ...c }; bond(); render(); send('advance'); $('#how').open = !KF.bond(cfg.bond).sec;      /* chưa xong phiên nào: mở sẵn phần hướng dẫn */ });
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local') { for (const k in ch) cfg[k] = ch[k].newValue === undefined ? DEF[k] : ch[k].newValue; status(); bond(); } });
setInterval(status, 1000); chrome.permissions.onAdded.addListener(perms);
