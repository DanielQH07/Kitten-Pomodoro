importScripts('focus.js');
// Trang tự thêm: chỉ chạy content script ở những trang người dùng đã cấp quyền riêng (optional_host_permissions).
// Đăng ký lại mỗi khi danh sách hoặc quyền thay đổi; đăng ký được Chrome giữ qua các lần mở lại.
const ID = 'custom-sites';

// 'https://www.shopee.vn/abc' -> '*://*.shopee.vn/*' (phần đường dẫn do content.js lọc)
function origins(text) {
  const out = new Set();
  for (const raw of String(text || '').split(/[\n,]/)) {
    const h = raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/:?#]/)[0];
    if (/^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(h)) out.add(`*://*.${h}/*`);
  }
  return [...out];
}

async function syncCustom() {
  const { custom = '' } = await chrome.storage.local.get('custom'), ok = [];
  for (const o of origins(custom)) if (await chrome.permissions.contains({ origins: [o] })) ok.push(o);
  const old = await chrome.scripting.getRegisteredContentScripts({ ids: [ID] });
  if (!ok.length) { if (old.length) await chrome.scripting.unregisterContentScripts({ ids: [ID] }); return; }
  const s = [{ id: ID, matches: ok, js: ['focus.js', 'content.js'], runAt: 'document_idle' }];
  if (old.length) await chrome.scripting.updateContentScripts(s); else await chrome.scripting.registerContentScripts(s);
  for (const t of await chrome.tabs.query({ url: ok })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['focus.js', 'content.js'] }).catch(() => {});   // tab đang mở sẵn
}
// Mèo nằm ở góc mọi trang làm việc: chỉ khi người dùng bật và đồng ý trong hộp hỏi quyền của Chrome
const ALL = 'all-pages', EVERY = ['http://*/*', 'https://*/*'];
async function syncAll() {
  const { corner = true } = await chrome.storage.local.get('corner'), want = corner && await chrome.permissions.contains({ origins: EVERY });
  const old = await chrome.scripting.getRegisteredContentScripts({ ids: [ALL] });
  if (!want) { if (old.length) await chrome.scripting.unregisterContentScripts({ ids: [ALL] }); return; }
  if (!old.length) await chrome.scripting.registerContentScripts([{ id: ALL, matches: EVERY, js: ['focus.js', 'content.js'], runAt: 'document_idle' }]);
  for (const t of await chrome.tabs.query({ url: EVERY })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['focus.js', 'content.js'] }).catch(() => {});
}
let chain = Promise.resolve();      // chạy lần lượt, tránh hai lần đăng ký chồng nhau
const queue = () => { chain = chain.then(syncCustom).then(syncAll).catch((e) => console.warn('custom sites:', e.message)); };

chrome.runtime.onInstalled.addListener(queue);
chrome.runtime.onStartup.addListener(queue);
chrome.permissions.onAdded.addListener(queue);
chrome.permissions.onRemoved.addListener(queue);
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.custom || ch.corner)) queue(); });

// ---------- Phiên tập trung ----------
const ST = chrome.storage.local;
const ALARM = 'focus-end', TICK = 'focus-badge';
let heartUntil = 0;
async function paint(f) {      // số phút còn lại trên icon, thấy được ở mọi tab mà không cần thêm quyền
  if (Date.now() < heartUntil) return;
  const now = Date.now(), m = Math.ceil((f.endsAt - now) / 60000);
  const text = f.phase === 'focus' ? String(Math.max(1, m)) : f.phase === 'paused' ? 'II' : f.phase === 'break' ? chrome.i18n.getMessage('badgePlay') : '';
  await chrome.action.setBadgeBackgroundColor({ color: f.phase === 'focus' ? '#f7c9be' : '#bfe8e4' });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#47241d' });
  await chrome.action.setBadgeText({ text });
}
async function arm(f) {
  if (f.endsAt && f.phase !== 'idle') { await chrome.alarms.create(ALARM, { when: f.endsAt }); await chrome.alarms.create(TICK, { periodInMinutes: 1 }); }
  else { await chrome.alarms.clear(ALARM); await chrome.alarms.clear(TICK); }
}
async function run(op, arg) {
  const c = await ST.get({ focus: KF.DEF, stayMin: 5, bond: null }), now = Date.now(), old = { ...KF.DEF, ...c.focus };
  let f = KF.OPS.advance(old, now, c.stayMin);                       // luôn chốt giờ trước rồi mới xử lý lệnh
  if (op && op !== 'advance' && op !== 'repair') f = KF.OPS[op](f, now, arg);
  const out = {}, b = KF.bond(c.bond), was = JSON.stringify(b);
  if (f !== old) out.focus = f;
  if (op === 'repair') b.debt = Math.max(0, b.debt - arg);              // chơi với mèo: chỉ bù khúc mờ, không cộng thêm
  b.debt += Math.max(0, f.lost - old.lost);
  if (old.phase === 'focus' && f.phase === 'break') {                // xong phiên: cộng thời gian đã tập trung; giờ nghỉ được lướt tự do hoặc gọi mèo tới chơi
    b.sec += KF.earned(old);
    Object.assign(out, { until: 0, counter: 0 });
  }
  KF.settle(b); if (JSON.stringify(b) !== was) out.bond = b;
  if (op === 'start') Object.assign(out, { until: 0, counter: 0 });
  if (op === 'stop' && old.phase === 'break') out.until = now;      // dừng giữa giờ nghỉ: mèo về luôn
  if (Object.keys(out).length) await ST.set(out);
  if (f !== old) await arm(f);
  await paint(f); return f;
}
let line = Promise.resolve();        // các lệnh chạy lần lượt, không ghi đè nhau
const focus = (op, arg) => (line = line.then(() => run(op, arg)).catch((e) => console.warn('focus:', e.message)));

chrome.alarms.onAlarm.addListener((a) => { if (a.name === ALARM || a.name === TICK) focus('advance'); });
const wakeUp = async () => { await focus('advance'); const { focus: f } = await ST.get('focus'); if (f) await arm(f); };
chrome.runtime.onStartup.addListener(wakeUp); chrome.runtime.onInstalled.addListener(wakeUp);

// Nhớ thứ tự các tab vừa dùng (chỉ số hiệu tab, không đọc địa chỉ) để nút "Quay lại làm việc" biết đường về
const recent = async () => (await chrome.storage.session.get({ recent: [] })).recent;
chrome.tabs.onActivated.addListener(async ({ tabId }) => { const r = await recent(); chrome.storage.session.set({ recent: [tabId, ...r.filter((t) => t !== tabId)].slice(0, 30) }); });
async function goBack(tab) {
  const { caught = [] } = await chrome.storage.session.get('caught'), tabs = await chrome.tabs.query({ windowId: tab.windowId });
  const ok = (id) => id !== tab.id && !caught.includes(id) && tabs.some((t) => t.id === id), id = (await recent()).find(ok) ?? tabs.map((t) => t.id).reverse().find(ok);
  if (id !== undefined) await chrome.tabs.update(id, { active: true }); else await chrome.tabs.create({ windowId: tab.windowId });
}
async function returned() {          // rời trang bị chặn: tim trên icon trong 4 giây
  heartUntil = Date.now() + 4000; await chrome.action.setBadgeText({ text: '♥' });
  setTimeout(() => { heartUntil = 0; focus('advance'); }, 4100);
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || m.k2 !== 'focus') return;
  if (m.op === 'back') { if (sender.tab) goBack(sender.tab).catch(() => {}); return; }
  if (m.op === 'inuse') { chrome.windows.get(sender.tab.windowId).then((w) => reply(w.focused && sender.tab.active), () => reply(false)); return true; }
  if (m.op === 'left') { returned().catch(() => {}); return; }
  if (m.op === 'repair') { focus('repair', Math.max(0, Math.min(60, Number(m.sec) || 0))); return; }
  if (!Object.hasOwn(KF.OPS, m.op)) return;
  if (m.op === 'strike' && sender.tab) chrome.storage.session.get({ caught: [] }).then(({ caught }) => chrome.storage.session.set({ caught: [sender.tab.id, ...caught.filter((t) => t !== sender.tab.id)].slice(0, 30) }));
  focus(m.op, Math.max(1, Math.min(120, Math.round(Number(m.min)) || 25))).then(reply); return true;
});
