// node tools/test_focus.js : kiểm tra luật của phiên tập trung (extension/focus.js)
const A = require('assert'), { DEF, OPS, active, guarding, today, STEPS, bond, settle, earned, view } = require('../extension/focus.js');
const M = 60000, T = new Date(2026, 11, 27, 9).getTime(); let f = OPS.start(DEF, T, 25);
A(active(f, T) && guarding(f, T)); A.equal(earned(f), 1500);
A.equal(OPS.advance(f, T + 24 * M, 5), f);
let b = OPS.advance(f, T + 25 * M, 5); A.equal(b.phase, 'break'); A.equal(b.done, 1); A.equal(b.endsAt, T + 30 * M);
A.equal(OPS.advance(b, T + 30 * M, 5).phase, 'idle'); A.equal(today(OPS.start(b, T + 31 * M, 25), T + 31 * M), 1); A.equal(today(b, T + 864e5), 0);
let late = OPS.advance(f, T + 40 * M, 5); A.equal(late.last, 'missed'); A.equal(late.done, 0);
let p = OPS.pause(f, T + 10 * M); A.equal(p.left, 15 * M); A(!active(p, T + 11 * M)); A.equal(OPS.advance(p, T + 99 * M, 5), p);
let r = OPS.resume(p, T + 60 * M); A.equal(r.endsAt, T + 75 * M); A(guarding(r, T + 61 * M));
let s = f; for (let i = 0; i < 40; i++) s = OPS.drain(s, T + M); A.equal(s.lost, 2400);
let g = OPS.pass(f, T + M); A.equal(g.passes, 1); A(active(g, T + 2 * M) && !guarding(g, T + 2 * M) && guarding(g, T + 6 * M)); A.equal(OPS.drain(g, T + 2 * M), g);
g = OPS.pass(g, T + 7 * M); A.equal(g.passes, 0); A.equal(OPS.pass(g, T + 13 * M), g);
A.equal(OPS.fail(f, T + M).last, 'failed'); A.equal(OPS.stop(f).phase, 'idle'); A.equal(OPS.strike(f, T).strikes, 1);
A.equal(earned(g), 900);      // xin phép 2 lần: mất 10 phút
const H = 3600, B = (o) => settle({ ...bond(null), ...o });
A.deepEqual(STEPS.map((x) => x / H), [0, 1, 2, 3, 5, 6, 24, 48, 168, 720]);
A.equal(B({ sec: H - 1 }).lv, 1); A.equal(B({ sec: H }).lv, 2); A.equal(B({ sec: 5 * H }).lv, 5); A.equal(B({ sec: 23 * H }).lv, 6); A.equal(B({ sec: 9999 * H }).lv, 10);
let d = B({ sec: H, debt: 1 }); A.equal(d.lv, 1); d.debt = 0; A.equal(settle(d).lv, 2);      // còn khúc mờ thì chưa lên cấp
d = B({ sec: 600, debt: 1200 }); let v = view(d); A.equal(v.net, -600); A.equal(v.pink, 0); A(v.fade > 16 && v.fade < 17);      // âm
v = view(B({ sec: 1800, debt: 900 })); A.equal(v.pink, 25); A.equal(v.fade, 25);
A.equal(settle({ v: 3, sec: 2 * H, debt: 9 * H, lv: 3 }).lv, 3);      // không tụt cấp
A.equal(bond({ xp: 128 }).lv, 5); A.equal(bond({ xp: 128 }).sec, 5 * H); A.equal(bond({ v: 3, sec: 60, debt: 0, lv: 1 }, 8).lv, 2); console.log('focus: ok');
