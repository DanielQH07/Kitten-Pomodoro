// Bảng cài đặt của extension: tự lưu vào chrome.storage.local (content script đọc cùng chỗ)
const ST = chrome.storage.local, $ = (s) => document.querySelector(s);
const NAMES = { facebook: 'Facebook', youtube: 'YouTube', shorts: 'YT Shorts', tiktok: 'TikTok', instagram: 'Instagram', x: 'X', reddit: 'Reddit', threads: 'Threads' };
const DEF = { appearMin: 15, stayMin: 5, hard: false, sites: Object.keys(NAMES), custom: '', volume: 0.6, music: true, counter: 0, until: 0, usage: null };
let cfg = { ...DEF }, saidT = 0;

const save = (o) => { Object.assign(cfg, o); ST.set(o); say('Đã lưu ✓'); };
function say(t, ms = 1400) { $('#msg').textContent = t; clearTimeout(saidT); if (ms) saidT = setTimeout(() => ($('#msg').textContent = ''), ms); }
const mins = (s) => (s < 60 ? `${s} giây` : `${Math.round(s / 60)} phút`);

function render() {
  $('#appearMin').value = cfg.appearMin; $('#stayMin').value = cfg.stayMin; $('#hard').checked = !!cfg.hard;
  $('#custom').value = cfg.custom || ''; $('#volume').value = cfg.volume; $('#music').checked = !!cfg.music;
  for (const el of document.querySelectorAll('#sites input')) el.checked = cfg.sites.includes(el.value);
  $('#all').textContent = cfg.sites.length ? 'Bỏ chọn hết' : 'Chọn hết';
  status();
}
function status() {
  const now = Date.now();
  if (cfg.until > now) $('#next').innerHTML = `🐱 Mèo đang ghé chơi, còn <b>${Math.ceil((cfg.until - now) / 60000)} phút</b>`;
  else $('#next').innerHTML = `Mèo tới sau <b>${mins(Math.max(0, cfg.appearMin * 60 - (cfg.counter || 0)))}</b> lướt các trang đã chọn`;
  const today = new Date().toLocaleDateString('sv'), u = cfg.usage && cfg.usage.date === today ? cfg.usage.sec : {};
  const top = Object.entries(u).sort((a, b) => b[1] - a[1]).slice(0, 4);
  $('#usage').innerHTML = top.length ? 'Hôm nay: ' + top.map(([h, s]) => `${h} <b>${mins(s)}</b>`).join(' · ') : 'Hôm nay chưa lướt trang nào trong danh sách.';
}
function bond() {
  let b = {}; try { b = JSON.parse(localStorage.getItem('kitten2-bond') || '{}'); } catch (_) {}
  const xp = b.xp || 0, l = Math.floor(Math.sqrt(xp / 8)) + 1, a = 8 * (l - 1) ** 2, n = 8 * l * l;
  $('#lv').textContent = 'Lv ' + l; $('#xp').textContent = `${xp} / ${n} điểm`; $('#xpBar').style.width = Math.round(100 * (xp - a) / (n - a)) + '%';
}

$('#sites').innerHTML = Object.entries(NAMES).map(([k, v]) => `<label class="chk"><input type="checkbox" value="${k}">${v}</label>`).join('');
$('#sites').addEventListener('change', () => save({ sites: [...document.querySelectorAll('#sites input:checked')].map((e) => e.value) }));
$('#all').onclick = () => { save({ sites: cfg.sites.length ? [] : Object.keys(NAMES) }); render(); };
const num = (id, lo, hi) => $('#' + id).addEventListener('change', (e) => { const v = Math.max(lo, Math.min(hi, Math.round(Number(e.target.value) || DEF[id]))); e.target.value = v; save({ [id]: v }); });
num('appearMin', 1, 240); num('stayMin', 1, 60);
$('#hard').onchange = (e) => save({ hard: e.target.checked });
$('#custom').addEventListener('change', (e) => save({ custom: e.target.value }));
$('#volume').oninput = (e) => save({ volume: Number(e.target.value) });
$('#music').onchange = (e) => save({ music: e.target.checked });

$('#call').onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:/.test(tab.url || '')) { say('Mở một trang web bình thường (http/https) rồi gọi mèo nhé.', 3500); return; }
  const until = Date.now() + cfg.stayMin * 60000; ST.set({ until, counter: 0 });
  try { await chrome.tabs.sendMessage(tab.id, { k2: 'call', until }); }
  catch (_) {      // tab mở trước khi cài extension: chưa có content script
    try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] }); await chrome.tabs.sendMessage(tab.id, { k2: 'call', until }); }
    catch (e) { say('Không gọi được mèo ở trang này. Tải lại trang rồi thử lại.', 3500); return; }
  }
  window.close();
};

ST.get(DEF, (c) => { cfg = { ...DEF, ...c }; render(); });
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local') { for (const k in ch) cfg[k] = ch[k].newValue; status(); } });
setInterval(status, 1000); bond();
