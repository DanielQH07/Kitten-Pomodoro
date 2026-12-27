// Phiên tập trung "Don't Wake the Cat": hàm thuần, dùng chung cho background, content script, popup và test Node.
// Trạng thái nằm ở chrome.storage.local.focus; chỉ background được ghi, nơi khác gửi tin nhắn { k2: 'focus', op }.
(() => {
  const MIN = 60000, LATE = 5 * MIN, PASS = 5 * MIN, DRAIN = 60;      // DRAIN: mỗi nhịp phạt làm mờ 60 giây của thanh chính
  const DEF = { phase: 'idle', endsAt: 0, left: 0, min: 25, lost: 0, passed: 0, strikes: 0, passes: 0, passUntil: 0, day: '', done: 0, last: '' };      // phase: idle | focus | paused | break
  const dayOf = (t) => new Date(t).toLocaleDateString('sv');
  const today = (f, now) => (f.day === dayOf(now) ? f.done : 0);
  const active = (f, now) => !!f && f.phase === 'focus' && now < f.endsAt;
  const guarding = (f, now) => active(f, now) && now >= (f.passUntil || 0);      // mèo có đang canh không (đang xin phép thì không)
  const idle = (f, last) => ({ ...f, phase: 'idle', endsAt: 0, left: 0, passUntil: 0, last });
  const OPS = {
    start: (f, now, min) => ({ ...DEF, day: dayOf(now), done: today(f, now), phase: 'focus', min, endsAt: now + min * MIN, passes: 2 }),
    pause: (f, now) => (active(f, now) ? { ...f, phase: 'paused', left: f.endsAt - now, endsAt: 0, passUntil: 0 } : f),
    resume: (f, now) => (f.phase === 'paused' ? { ...f, phase: 'focus', endsAt: now + f.left, left: 0 } : f),
    stop: (f) => (f.phase === 'idle' ? f : idle(f, 'stopped')),
    strike: (f, now) => (active(f, now) ? { ...f, strikes: f.strikes + 1 } : f),
    drain: (f, now) => (guarding(f, now) ? { ...f, lost: f.lost + DRAIN } : f),
    fail: (f, now) => (guarding(f, now) ? idle(f, 'failed') : f),
    pass: (f, now) => (guarding(f, now) && f.passes > 0 ? { ...f, passes: f.passes - 1, passUntil: now + PASS, passed: f.passed + Math.round(Math.min(PASS, f.endsAt - now) / 1000) } : f),
    // tới giờ: focus -> break -> idle. Trễ quá 5 phút (máy ngủ, Chrome tắt) thì phiên không được tính
    advance: (f, now, breakMin) => {
      if (f.phase === 'focus' && now >= f.endsAt) {
        if (now - f.endsAt > LATE) return idle(f, 'missed');
        return { ...f, phase: 'break', endsAt: now + breakMin * MIN, day: dayOf(now), done: today(f, now) + 1, last: 'done', passUntil: 0 };
      }
      return f.phase === 'break' && now >= f.endsAt ? idle(f, 'done') : f;
    },
  };
  // ---------- Thanh thân thiết: tính bằng giây tập trung ----------
  // sec: tổng thời gian Pomodoro đã xong, chỉ tăng. debt: khúc mờ do lướt mạng trong phiên, chỉ chơi với mèo mới bù lại (được phép lớn hơn sec, tức là âm).
  // Lên cấp khi đủ giờ VÀ hết khúc mờ. Cấp đã đạt không bị tụt.
  const H = 3600, STEPS = [0, 1, 2, 3, 5, 6, 24, 48, 168, 720].map((h) => h * H), MAX = STEPS.length;      // STEPS[k]: tổng giờ để đạt cấp k + 1
  const NEW = { v: 3, sec: 0, debt: 0, lv: 1 };
  const earned = (f) => Math.max(0, f.min * 60 - (f.passed || 0));      // 5 phút xin phép không phải là tập trung
  const settle = (b) => { while (b.lv < MAX && b.debt <= 0 && b.sec >= STEPS[b.lv]) b.lv++; return b; };
  const oldLevel = (xp) => Math.min(MAX, Math.floor(Math.sqrt((xp || 0) / 8)) + 1);
  // đọc điểm; bản cũ tính bằng xp thì giữ nguyên cấp đã đạt, thanh bắt đầu từ mốc của cấp đó
  function bond(raw, legacyXp = 0) {
    const b = raw && raw.v === 3 ? { ...NEW, ...raw } : { ...NEW }, lv = oldLevel(Math.max(raw && raw.v !== 3 ? raw.xp || 0 : 0, legacyXp));
    if (lv > b.lv) { b.lv = lv; b.sec = Math.max(b.sec, STEPS[lv - 1]); }
    return b;
  }
  function view(b) {      // phần hồng và phần mờ của cấp hiện tại, tính theo %
    const a = STEPS[b.lv - 1], n = b.lv < MAX ? STEPS[b.lv] : STEPS[MAX - 1], at = (s) => (b.lv >= MAX ? 100 : Math.max(0, Math.min(100, (s - a) / (n - a) * 100)));
    const net = b.sec - b.debt, pink = b.lv >= MAX && b.debt > 0 ? Math.max(0, 100 - b.debt / a * 100) : at(net);
    return { net, next: n, pink, fade: at(b.sec) - pink, below: Math.max(0, a - net), max: b.lv >= MAX };
  }
  const api = { DEF, OPS, active, guarding, today, STEPS, bond, settle, earned, view };
  if (typeof module !== 'undefined') module.exports = api; else globalThis.KF = api;
})();
