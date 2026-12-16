// Bảng cài đặt của extension: tự lưu vào chrome.storage.local (content script đọc cùng chỗ)
const ST = chrome.storage.local, $ = (s) => document.querySelector(s);
const t = (k, ...a) => chrome.i18n.getMessage(k, a.map(String));
document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll('[data-i]')) el.textContent = t(el.dataset.i);
for (const el of document.querySelectorAll('[data-l]')) el.ariaLabel = t(el.dataset.l);
const NAMES = { facebook: 'Facebook', youtube: 'YouTube', shorts: 'YT Shorts', tiktok: 'TikTok', instagram: 'Instagram', x: 'X', reddit: 'Reddit', threads: 'Threads' };
const DEF = { appearMin: 15, stayMin: 5, hard: false, sites: Object.keys(NAMES), custom: '', volume: 0.6, music: true, counter: 0, until: 0, usage: null };
let cfg = { ...DEF }, saidT = 0;

const save = (o) => { Object.assign(cfg, o); ST.set(o); say(t('saved')); };
function say(text, ms = 1400) { $('#msg').textContent = text; clearTimeout(saidT); if (ms) saidT = setTimeout(() => ($('#msg').textContent = ''), ms); }
const mins = (s) => (s < 60 ? t('sec', s) : t('min', Math.round(s / 60)));

function render() {
  $('#appearMin').value = cfg.appearMin; $('#stayMin').value = cfg.stayMin; $('#hard').checked = !!cfg.hard;
  $('#custom').value = cfg.custom || ''; $('#volume').value = cfg.volume; $('#music').checked = !!cfg.music;
  for (const el of document.querySelectorAll('#sites input')) el.checked = cfg.sites.includes(el.value);
  $('#all').textContent = t(cfg.sites.length ? 'none' : 'all');
  status(); perms();
}
function status() {
  const now = Date.now();
  const here = cfg.until > now, locked = here && !!cfg.hard;
  $('#next').textContent = here ? t('here', t('min', Math.ceil((cfg.until - now) / 60000))) : t('next', mins(Math.max(0, cfg.appearMin * 60 - (cfg.counter || 0))));
  for (const el of document.querySelectorAll('#hard, #all, #custom, #add, #sites input')) el.disabled = locked;      // mèo khó đuổi: không lách bằng bảng cài đặt
  $('#lock').textContent = locked ? t('locked') : '';
  const today = new Date().toLocaleDateString('sv'), u = cfg.usage && cfg.usage.date === today ? cfg.usage.sec : {};
  const top = Object.entries(u).sort((a, b) => b[1] - a[1]).slice(0, 4);
  $('#usage').textContent = top.length ? t('today', top.map(([h, s]) => `${h} ${mins(s)}`).join(' · ')) : t('todayNone');
}
function bond() {
  let b = {}; try { b = JSON.parse(localStorage.getItem('kitten2-bond') || '{}'); } catch (_) {}
  const xp = b.xp || 0, l = Math.floor(Math.sqrt(xp / 8)) + 1, a = 8 * (l - 1) ** 2, n = 8 * l * l;
  $('#lv').textContent = 'Lv ' + l; $('#xp').textContent = t('pts', xp, n); $('#xpBar').style.width = Math.round(100 * (xp - a) / (n - a)) + '%';
}

$('#sites').innerHTML = Object.entries(NAMES).map(([k, v]) => `<label class="chip"><input type="checkbox" value="${k}"><span>${v}</span></label>`).join('');
$('#sites').addEventListener('change', () => save({ sites: [...document.querySelectorAll('#sites input:checked')].map((e) => e.value) }));
$('#all').onclick = () => { save({ sites: cfg.sites.length ? [] : Object.keys(NAMES) }); render(); };
const num = (id, lo, hi) => $('#' + id).addEventListener('change', (e) => { const v = Math.max(lo, Math.min(hi, Math.round(Number(e.target.value) || DEF[id]))); e.target.value = v; save({ [id]: v }); });
num('appearMin', 1, 240); num('stayMin', 1, 60);
for (const b of document.querySelectorAll('[data-step]')) b.onclick = () => {      // − / +: 5 phút một nấc (1 -> 5 -> 10...), giờ nghỉ 1 phút một nấc
  const el = $('#' + b.dataset.step), by = Number(b.dataset.by), v = Number(el.value) || 0, n = Math.abs(by);
  el.value = by > 0 ? Math.floor(v / n) * n + n : Math.ceil(v / n) * n - n;
  if (Number(el.value) < 1) el.value = 1;
  el.dispatchEvent(new Event('change'));
};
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
$('#volume').oninput = (e) => save({ volume: Number(e.target.value) });
$('#music').onchange = (e) => save({ music: e.target.checked });

$('#call').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:/.test(tab.url || '')) { say(t('needPage'), 3500); return; }
  const until = Date.now() + cfg.stayMin * 60000; ST.set({ until, counter: 0 });
  try { await chrome.tabs.sendMessage(tab.id, { k2: 'call', until }); }
  catch (_) {      // tab mở trước khi cài extension: chưa có content script
    try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] }); await chrome.tabs.sendMessage(tab.id, { k2: 'call', until }); }
    catch (e) { say(t('callFail'), 3500); return; }
  }
  window.close();
};

ST.get(DEF, (c) => { cfg = { ...DEF, ...c }; render(); });
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local') { for (const k in ch) cfg[k] = ch[k].newValue === undefined ? DEF[k] : ch[k].newValue; status(); bond(); } });
setInterval(status, 1000); bond(); chrome.permissions.onAdded.addListener(perms);
