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
  const s = [{ id: ID, matches: ok, js: ['content.js'], runAt: 'document_idle' }];
  if (old.length) await chrome.scripting.updateContentScripts(s); else await chrome.scripting.registerContentScripts(s);
  for (const t of await chrome.tabs.query({ url: ok })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content.js'] }).catch(() => {});   // tab đang mở sẵn
}
let chain = Promise.resolve();      // chạy lần lượt, tránh hai lần đăng ký chồng nhau
const queue = () => { chain = chain.then(syncCustom).catch((e) => console.warn('custom sites:', e.message)); };

chrome.runtime.onInstalled.addListener(queue);
chrome.runtime.onStartup.addListener(queue);
chrome.permissions.onAdded.addListener(queue);
chrome.permissions.onRemoved.addListener(queue);
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.custom) queue(); });
