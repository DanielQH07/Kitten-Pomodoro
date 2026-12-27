// Thử extension trên localhost, không cần cài: node tools/dev_server.js  ->  http://localhost:8137/
// Chạy đúng các file trong extension/, chỉ thay các API chrome.* bằng bản giả (SHIM). /work = trang làm việc, /social = trang bị chặn.
const http = require('http'), fs = require('fs'), path = require('path');
const EXT = path.join(__dirname, '..', 'extension'), PORT = Number(process.env.PORT) || 8137;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };

function shim(MSG) {
  const PRE = 'demo:', TOP = window.top, ls = [], ml = [], EV = { addListener() {} };
  const read = (k) => { try { const v = localStorage.getItem(PRE + k); return v === null ? undefined : JSON.parse(v); } catch (_) { return undefined; } };
  const area = (name) => ({
    async get(k, cb) {
      const out = {};
      if (typeof k === 'string') k = [k];
      if (Array.isArray(k)) { for (const i of k) { const v = read(name + i); if (v !== undefined) out[i] = v; } }
      else for (const i in k) { const v = read(name + i); out[i] = v === undefined ? k[i] : v; }
      if (typeof cb === 'function') cb(out);
      return out;
    },
    async set(o) {
      const ch = {};
      for (const k in o) { const oldValue = read(name + k); localStorage.setItem(PRE + name + k, JSON.stringify(o[k])); if (JSON.stringify(oldValue) !== JSON.stringify(o[k])) ch[k] = { oldValue, newValue: o[k] }; }
      if (name === 'local.' && Object.keys(ch).length) setTimeout(() => ls.forEach((f) => f(ch, 'local')));
    },
  });
  addEventListener('storage', (e) => { const p = PRE + 'local.'; if (e.key && e.key.startsWith(p)) ls.forEach((f) => f({ [e.key.slice(p.length)]: { newValue: e.newValue === null ? undefined : JSON.parse(e.newValue) } }, 'local')); });
  const tab = { id: 1, windowId: 1, active: true, url: 'http://localhost/' };
  // "background" nằm ở trang ngoài cùng; bảng extension và khung mèo gửi tin về đó
  const send = (m) => new Promise((ok) => { let wait = false; for (const f of TOP.__bg || []) if (f(m, { tab }, ok) === true) wait = true; if (!wait) ok(); });
  const alarms = {}, al = [];
  window.__msg = ml;
  window.chrome = {
    storage: { local: area('local.'), session: area('session.'), onChanged: { addListener: (f) => ls.push(f) } },
    runtime: { id: 'demo', getURL: (p) => location.origin + '/' + p, sendMessage: send, onMessage: { addListener: (f) => ml.push(f) }, onInstalled: EV, onStartup: { addListener: (f) => setTimeout(f) } },
    i18n: { getUILanguage: () => 'vi', getMessage: (k, a = []) => (MSG[k] ? MSG[k].message.replace(/\$[A-Z0-9]+\$/g, (x) => { const p = MSG[k].placeholders[x.slice(1, -1).toLowerCase()]; return [].concat(a)[Number(p.content.slice(1)) - 1]; }) : '') },
    alarms: { onAlarm: { addListener: (f) => al.push(f) }, getAll: async () => [], clear: async (n) => { clearTimeout(alarms[n]); clearInterval(alarms[n]); },
      create: async (name, o) => { clearTimeout(alarms[name]); clearInterval(alarms[name]); const go = () => al.forEach((f) => f({ name })); alarms[name] = o.when ? setTimeout(go, Math.max(0, o.when - Date.now())) : setInterval(go, o.periodInMinutes * 60000); } },
    action: { setBadgeText: async ({ text }) => { const b = document.querySelector('#badge'); if (b) { b.textContent = text; b.hidden = !text; } }, setBadgeBackgroundColor: async () => {}, setBadgeTextColor: async () => {} },
    tabs: { onActivated: EV, query: async () => [tab], update: async () => { TOP.location.href = '/work'; }, create: async () => { TOP.location.href = '/work'; }, sendMessage: async (id, m) => { TOP.__msg.forEach((f) => f(m, {}, () => {})); } },
    windows: { get: async () => ({ focused: TOP.document.hasFocus() }) },
    permissions: { onAdded: EV, onRemoved: EV, contains: async () => true, request: async () => true },
    scripting: { getRegisteredContentScripts: async () => [], executeScript: async () => {} },
  };
  if (window === TOP) { window.__bg = ml; window.importScripts = () => {}; }
  if (read('local.custom') === undefined) localStorage.setItem(PRE + 'local.custom', JSON.stringify('localhost/social'));
}
const SHIM = () => `<script>(${shim})(${fs.readFileSync(path.join(EXT, '_locales/vi/messages.json'), 'utf8')})</script>`;

const page = (kind) => `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${kind === 'work' ? 'Bài báo cáo' : 'Mạng xã hội giả'}</title>${SHIM()}
<style>*{box-sizing:border-box}body{margin:0;font:16px/1.6 "Segoe UI",system-ui,sans-serif;background:${kind === 'work' ? '#f3ede4' : '#1d1b22'};color:${kind === 'work' ? '#3b2f2f' : '#eee'}}
nav{position:sticky;top:0;z-index:2;display:flex;gap:6px;align-items:end;padding:8px 14px 0;background:#d9cdbf}nav a{padding:9px 18px;border-radius:12px 12px 0 0;text-decoration:none;color:#4f312a;background:#cbbcab;font-weight:600}nav a.on{background:#fffaf1}
nav .ic{margin-left:auto;position:relative;padding:0 6px 6px}nav .ic img{width:32px;height:32px;display:block}#badge{position:absolute;right:0;bottom:2px;padding:0 5px;border-radius:7px;background:#f7c9be;color:#47241d;font:700 11px/16px system-ui}#badge[hidden]{display:none}
.w{display:flex;flex-wrap:wrap;gap:20px;justify-content:center;padding:20px}.doc{flex:1 1 230px;max-width:680px;min-height:420px;padding:26px 30px;background:#fff;border-radius:6px;box-shadow:0 2px 14px #0001}.doc h1{margin-top:0}
iframe.pop{order:-1;width:366px;height:620px;border:0;border-radius:16px;box-shadow:0 8px 30px #0003;background:#fdf1e3}
.f{width:min(520px,94vw);margin:20px auto}.p{background:#2a2731;border-radius:18px;margin-bottom:20px;overflow:hidden}.p b{display:block;padding:14px 16px}.p div{height:400px}.p video{display:block;width:100%;background:#7a4b8c}</style>
<nav><a href="/work"${kind === 'work' ? ' class="on"' : ''}>Bài báo cáo</a><a href="/social"${kind === 'work' ? '' : ' class="on"'}>Mạng xã hội</a><span class="ic"><img src="/icons/icon48.png" alt="Icon extension"><span id="badge" hidden></span></span></nav>
${kind === 'work' ? `<div class="w"><div class="doc"><h1>Thử mèo ăn con trỏ</h1><ol><li>Bấm nút bắt đầu tập trung ở bảng bên trái. Mèo nằm ngủ ở góc dưới bên phải, vuốt thử, rồi nắm lên thảy sang chỗ khác.</li><li>Bấm tab <b>Mạng xã hội</b> ở trên cùng. Lần đầu mèo chỉ hé mắt cảnh cáo, ở lại hoặc mở lần nữa là mất con trỏ.</li><li>Muốn xem giờ nghỉ: bấm <button id="skip" type="button">Tua tới giờ nghỉ</button> khi đang tập trung.</li></ol><p contenteditable>Gõ thử vào đây như đang làm việc…</p></div><iframe class="pop" src="/popup.html" title="Bảng extension"></iframe></div>`
    : `<div class="f"><div class="p"><b>Video đang phát (mèo ăn con trỏ thì phải dừng)</b><video src="/kitten/clips/meme.webm" autoplay loop muted controls></video></div>${['#e8703a', '#3d6b8f', '#7a4b8c', '#2f7d6b', '#c2454b', '#46508f', '#e8703a', '#3d6b8f', '#7a4b8c', '#2f7d6b'].map((c, i) => `<div class="p"><b>Bài đăng ${i + 1}</b><div style="background:${c}"></div></div>`).join('')}</div>`}
<script>const sk=document.querySelector('#skip');if(sk)sk.onclick=async()=>{const {focus:f}=await chrome.storage.local.get('focus');if(!f||f.phase!=='focus')return;await chrome.storage.local.set({focus:{...f,endsAt:Date.now()}});chrome.runtime.sendMessage({k2:'focus',op:'advance'})}</script>
<script src="/focus.js"></script><script src="/bg.js"></script><script src="/content.js"></script></html>`;

http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://localhost').pathname);
  const out = (body, type = TYPES['.html']) => { r.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); };
  if (p === '/') { r.writeHead(302, { location: '/work' }); return r.end(); }
  if (p === '/work' || p === '/social') return out(page(p.slice(1)));
  if (p === '/bg.js') return out(`(() => {${fs.readFileSync(path.join(EXT, 'background.js'), 'utf8')}\n})();`, TYPES['.js']);
  const f = path.join(EXT, p);
  if (!f.startsWith(EXT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  const ext = path.extname(f);
  if (ext === '.html') return out(fs.readFileSync(f, 'utf8').replace(/<meta charset="utf-8">/, (m) => m + SHIM()));
  out(fs.readFileSync(f), TYPES[ext] || 'application/octet-stream');
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}/`));
