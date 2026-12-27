// Cảm giác chạm: lông mèo xô theo tay (WebGL), bàn tay thay cho con trỏ, cần câu có dây mềm (ảnh trong assets/).
// engine.js gọi vào; mọi thứ ở đây chỉ là hình ảnh, không giữ luật chơi.
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- Lông mèo ----------
  // Lưới lò xo phủ lên khung clip: tay kéo các ô quanh nó đi theo rồi chúng bật về. Shader dùng lưới này để xô điểm ảnh.
  // Chỉ chạy khi tay đang chạm hoặc lông chưa đứng yên; lúc khác video hiện thẳng, không tốn gì.
  const GX = 57, GY = 33;
  const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D T, F; uniform vec2 S, A; uniform float zoom, breathe, soft;
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec4 cat(vec2 p){
  vec2 u = (A+(p-A)/vec2(zoom,zoom*breathe))/S;
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0.);
  float m = mix(1., smoothstep(0.,.03,u.x)*smoothstep(0.,.03,1.-u.x)*smoothstep(0.,.05,u.y), soft);
  return texture(T,u)*m;
}
void main(){
  vec2 p = v*S; vec4 f = texture(F,v);
  vec2 q = p-f.xy;
  float tuft = n(q*.13)*.6+n(q*.31)*.4-.5;                 // từng chòm lông đi hơi khác nhau
  q -= f.xy*tuft*.3;
  vec4 c = cat(q);
  vec2 d = normalize(vec2(1.,.22));
  float row = dot(q,vec2(-d.y,d.x)), strand = n(vec2(dot(q,d)*.02+n(vec2(row*.17,3.))*9., row*.15))*.6+n(vec2(dot(q,d)*.034+n(vec2(row*.31,9.))*7., row*.33))*.4-.5;      // vệt lông vừa vuốt
  c.rgb *= 1.+clamp(f.z,0.,1.)*(strand*.3+.03)-clamp(f.w,0.,1.)*.13;      // f.w: tối nhẹ ngay dưới bàn tay
  o = vec4(min(c.rgb,vec3(c.a)),c.a);
}`;
  function Fur(host, FW, FH, AX, FEET, mask) {
    const cv = document.createElement('canvas'); cv.className = 'fur'; host.appendChild(cv);
    const N = GX * GY, f = new Float32Array(N * 4), vx = new Float32Array(N), vy = new Float32Array(N);
    let gl = null, U = {}, texT, texF, on = false, dead = false, energy = 0, q = 0, slow = 0, cut = 1, lastKey = null;
    function init() {
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
      if (!gl) { dead = true; return; }
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { dead = true; return; }
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const k of ['T', 'F', 'S', 'A', 'zoom', 'breathe', 'soft']) U[k] = gl.getUniformLocation(p, k);
      const tex = (u) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
      texT = tex(0); texF = tex(1); gl.uniform1i(U.T, 0); gl.uniform1i(U.F, 1);
      gl.uniform2f(U.S, FW, FH); gl.uniform2f(U.A, AX, FEET);
    }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); off(); dead = true; });
    function off() { if (!on) return; on = false; host.classList.remove('furry'); f.fill(0); vx.fill(0); vy.fill(0); }

    // c: {x,y: tay trong khung clip, dx,dy: tay vừa đi, k: 0..1 độ ấn}
    function step(c, dt, R) {
      if (c && (c.k > 0.02)) {
        const r2 = R * R, sp = Math.hypot(c.dx, c.dy), far = R * 2.4;
        const x0 = Math.max(0, ((c.x - far) / FW * (GX - 1)) | 0), x1 = Math.min(GX - 1, Math.ceil((c.x + far) / FW * (GX - 1)));
        const y0 = Math.max(0, ((c.y - far) / FH * (GY - 1)) | 0), y1 = Math.min(GY - 1, Math.ceil((c.y + far) / FH * (GY - 1)));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const X = i / (GX - 1) * FW - c.x, Y = j / (GY - 1) * FH - c.y, d2 = X * X + Y * Y, w = Math.exp(-d2 / r2), wide = Math.exp(-d2 / (r2 * 4.4)), n = j * GX + i;
          const g = (w * 0.8 + wide * 0.17) * c.k, room = Math.max(0, 1 - Math.hypot(f[n * 4], f[n * 4 + 1]) / 82);      // càng căng càng khó kéo thêm
          f[n * 4] += c.dx * g * room; f[n * 4 + 1] += c.dy * g * room;
          vy[n] += (w * 1250 + wide * 260) * c.k * c.press * dt;                 // ấn: lún xuống
          vx[n] += X / R * w * 620 * c.k * c.press * dt;                        // và phình nhẹ hai bên
          f[n * 4 + 2] = Math.min(1, f[n * 4 + 2] + w * c.k * sp * 0.006);
          f[n * 4 + 3] += (w * c.k * (0.35 + 0.65 * c.press) - f[n * 4 + 3]) * Math.min(1, dt * 16);
        }
        energy = 1;
      }
      const s = Math.max(1, Math.ceil(dt / 0.009)), h = dt / s, K = 105, D = 10.5; let e = 0;
      for (let n = 0; n < N; n++) {
        let x = f[n * 4], y = f[n * 4 + 1], a = vx[n], b = vy[n];
        if (x || y || a || b) { for (let i = 0; i < s; i++) { a += (-K * x - D * a) * h; b += (-K * y - D * b) * h; x += a * h; y += b * h; } }
        if (Math.abs(x) + Math.abs(y) < 0.02 && Math.abs(a) + Math.abs(b) < 0.5) x = y = a = b = 0;
        f[n * 4] = x; f[n * 4 + 1] = y; vx[n] = a; vy[n] = b;
        f[n * 4 + 2] *= Math.exp(-dt * 1.5); if (!c || c.k <= 0.02) f[n * 4 + 3] *= Math.exp(-dt * 12);
        const m = Math.abs(x) + Math.abs(y) + f[n * 4 + 2] * 3 + f[n * 4 + 3] * 3; if (m > e) e = m;
      }
      energy = e;
    }
    // el: lớp đang hiện (video/ảnh). Trả về true nếu canvas đang thay cho lớp đó.
    function draw(el, o, dt, scale) {
      if (dead || !el || energy < 0.12) { off(); return false; }
      if (!gl) { init(); if (dead) return false; }
      if (el.tagName === 'VIDEO' ? el.readyState < 2 : !el.complete || !el.naturalWidth) { off(); return false; }
      if (on) { slow += ((dt > 0.03 ? 1 : 0) - slow) * 0.03; if (slow > 0.7) { slow = 0; cut *= 0.6; if (cut < 0.3) { off(); dead = true; return false; } } }      // máy yếu: giảm nét, cùng lắm thì tắt
      const want = Math.min(1, Math.ceil(clamp(scale * (window.devicePixelRatio || 1) * 1.15 * cut, 0.2, 1) * 8) / 8);
      if (want !== q) { q = want; cv.width = Math.round(FW * q); cv.height = Math.round(FH * q); gl.viewport(0, 0, cv.width, cv.height); }
      const key = el.tagName === 'VIDEO' ? el.currentTime : -1;
      try {
        if (!on || lastKey !== key || cv._el !== el) {
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el); lastKey = key; cv._el = el;
        }
      } catch (e) { off(); dead = true; return false; }
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texF); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GX, GY, 0, gl.RGBA, gl.FLOAT, f);
      gl.uniform1f(U.zoom, o.zoom || 1); gl.uniform1f(U.breathe, o.breathe || 1); gl.uniform1f(U.soft, mask && el.tagName === 'VIDEO' ? 1 : 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!on) { on = true; host.classList.add('furry'); }
      return true;
    }
    // biên dịch shader + nạp thử một hình từ trước, để cú chạm đầu tiên không khựng
    function warm(el) { if (on || dead || gl) return; energy = 1; if (draw(el, {}, 0, 0.3)) off(); energy = 0; }
    return { step, draw, off, warm, get on() { return on; }, get dead() { return dead; }, get energy() { return energy; } };
  }

  // ---------- Bàn tay ----------
  // assets/hand.webp: 7 dáng xếp ngang, ngón từ duỗi tới co (tools/build_art.py). Đổi dáng theo tay vuốt nên các ngón như đang gãi.
  const HW = 316, HH = 352, HN = 7, HAX = 0.25, HAY = 0.87, GAX = 0.52, GAY = 0.75;      // cỡ một dáng, điểm chạm (đầu ngón giữa), điểm nắm (giữa ngón trỏ và ngón cái)
  const img = (cls, src, host) => { const n = new Image(); n.className = cls; n.src = 'assets/' + src; n.alt = ''; n.draggable = false; n.decoding = 'async'; host.appendChild(n); return n; };
  function Hand(host) {
    const el = document.createElement('div'); el.id = 'handfx'; const strip = img('', 'hand.webp', el); host.appendChild(el);
    const s = { x: 0, y: 0, rot: 0, rv: 0, press: 0, grab: 0, show: 0, t: 0, c: 0, cv: 0, f: -1, set: false };
    // o: {x,y,vx,vy,show,press,grab,size}; grab: đang nắm gáy nhấc mèo lên
    function step(o, dt) {
      s.show += ((o.show ? 1 : 0) - s.show) * Math.min(1, dt * (o.show ? 18 : 12));
      if (s.show < 0.02 && !o.show) { if (s.vis) { el.style.display = 'none'; s.vis = false; } s.set = false; return; }
      if (!s.vis) { el.style.display = 'block'; s.vis = true; }
      if (!s.set) { s.x = o.x; s.y = o.y; s.set = true; s.grab = o.grab ? 1 : 0; }
      s.grab += ((o.grab ? 1 : 0) - s.grab) * (1 - Math.exp(-dt * 16));
      const k = 1 - Math.exp(-dt * 42); s.x += (o.x - s.x) * k; s.y += (o.y - s.y) * k;      // gần như dính vào con trỏ, chỉ lọc rung
      s.press += ((o.press ? 1 : 0) - s.press) * (1 - Math.exp(-dt * 20)); s.t += dt;
      const h = Math.min(dt, 0.033), sp = Math.hypot(o.vx, o.vy);
      s.rv += (-150 * (s.rot - clamp(o.vx * 0.014, -13, 13)) - 17 * s.rv) * h; s.rot += s.rv * h;
      // ngón trễ theo hướng vuốt, cộng nhịp gãi nhẹ khi đang chạm
      const want = o.grab ? 0.95 : clamp(-o.vx * 0.0011, -0.85, 0.85) * (0.35 + 0.65 * s.press) + s.press * Math.sin(s.t * 8.5) * (0.22 + 0.2 * Math.min(1, sp / 500)) - 0.12 * (1 - s.press);
      s.cv += (-230 * (s.c - want) - 21 * s.cv) * h; s.c += s.cv * h;
      const f = clamp(Math.round((s.c + 1) / 2 * (HN - 1)), 0, HN - 1); if (f !== s.f) { s.f = f; strip.style.transform = `translate3d(${-f * HW}px,0,0)`; }
      const sc = o.size * 1.46 / HW * (1.09 - 0.11 * s.press) * (0.85 + 0.15 * s.show);
      el.style.opacity = s.show.toFixed(3);
      el.style.transform = `translate(${s.x.toFixed(2)}px,${(s.y - 5 * (1 - s.press)).toFixed(2)}px) rotate(${s.rot.toFixed(2)}deg) scale(${sc.toFixed(4)}) translate(${(-(HAX + (GAX - HAX) * s.grab) * HW).toFixed(1)}px,${(-(HAY + (GAY - HAY) * s.grab) * HH).toFixed(1)}px)`;
    }
    return { step, el, get shown() { return s.show > 0.5; } };
  }

  // ---------- Cần câu lông vũ ----------
  // Ghép từ ảnh: thân cần xoay quanh đầu cần, dây vẽ bằng SVG, hai hạt ở cuối dây, chùm lông có 3 dáng (buông / bạt trái / bạt phải).
  // LURE: ảnh, cỡ, tâm vòng khuyên (tỉ lệ), chùm lông trong ảnh đang nghiêng bao nhiêu độ so với phương thẳng đứng (dương = sang trái)
  const LURE = [['lure-c.webp', 237, 299, 0.4985, 0.0458, 0], ['lure-l.webp', 220, 250, 0.8738, 0.0663, 27], ['lure-r.webp', 229, 245, 0.0754, 0.0691, -33]];
  const LS = 0.38, ROD = [720, 72, 0.02, 0.5];      // tỉ lệ chùm lông; thân cần: rộng, cao, neo
  function Wand(box) {
    const rod = img('rod', 'rod.webp', box), svg = document.createElementNS(NS, 'svg'); box.appendChild(svg);
    svg.innerHTML = '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="#a78a6c"/><path stroke="#ecdcc6"/></g>';
    const [P1, P2] = svg.querySelectorAll('path'), beads = img('beads', 'beads.webp', box);
    const lure = LURE.map((l) => { const n = img('lure', l[0], box); n.style.width = l[1] + 'px'; n.style.height = l[2] + 'px'; n.style.transformOrigin = '0 0'; return n; });
    const N = 9, pts = [], w = { fx: innerWidth / 2, fy: innerHeight / 2, vx: 0, vy: 0, tx: 0, ty: 0, init: false, hold: null };
    let acc = 0, side = 1, bend = 0, bv = 0, ang = 0, av = 0, lx = 0, ly = 0, sw = 0, sv = 0, cur = 0;
    const set = (el, d, sw_) => { el.setAttribute('d', d); if (el._w !== sw_) { el._w = sw_; el.setAttribute('stroke-width', sw_); } };
    // đổi dáng: dáng mới hiện ngay bên dưới, dáng cũ tan đi ở trên nên không bị nháy
    const show = (i) => { lure.forEach((n, j) => { n.style.transition = j === i ? 'none' : 'opacity .13s linear'; n.style.zIndex = j === i ? 1 : 2; n.style.opacity = j === i ? 1 : 0; }); cur = i; };
    show(0);
    w.grab = (ms, now) => { w.hold = { until: now + ms, x: w.fx, y: w.fy }; };      // mèo đang ngậm lông: đầu dây dính lại một lúc
    w.step = (px, py, k, dt, now) => {
      const L = 92 * k, seg = L / (N - 1);
      if (!w.init) { w.init = true; w.hold = null; w.tx = lx = px; w.ty = ly = py; side = px < innerWidth * 0.55 ? 1 : -1; pts.length = 0; for (let i = 0; i < N; i++) pts.push({ x: px, y: py + i * seg, ox: px, oy: py + i * seg }); bend = bv = sw = sv = 0; }
      const goal = px < innerWidth * 0.45 ? 1 : px > innerWidth * 0.55 ? -1 : Math.sign(side) || 1; side += (goal - side) * (1 - Math.exp(-dt * 7));      // đổi tay cầm từ từ, không lật cái rụp
      if (w.hold && (now > w.hold.until || Math.hypot(px - w.hold.x, py - w.hold.y) > L * 2.1)) { const e = pts[N - 1]; e.oy = e.y + 5 * k; w.hold = null; }      // tuột ra thì nảy lên
      const H = 1 / 240; acc = Math.min(acc + dt, 0.05); const n = Math.floor(acc / H); acc -= n * H;
      const sx = w.tx, sy = w.ty, gx = sx + (px - sx) * (1 - Math.exp(-dt * 30)), gy = sy + (py - sy) * (1 - Math.exp(-dt * 30));
      for (let i = 1; i <= n; i++) {
        const u = i / n; w.tx = sx + (gx - sx) * u; w.ty = sy + (gy - sy) * u;
        const ax = (w.tx - lx) / H; lx = w.tx; ly = w.ty;
        bv += (-260 * bend - 15 * bv - ax * 0.9) * H; bend += bv * H;                 // cần dẻo: ngọn trễ lại khi vung
        for (let j = 1; j < N; j++) { const p = pts[j], d = j === N - 1 ? 0.9955 : 0.991, vx = (p.x - p.ox) * d, vy = (p.y - p.oy) * d; p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + 1900 * k * H * H; }
        for (let it = 0; it < 7; it++) {
          pts[0].x = w.tx; pts[0].y = w.ty; if (w.hold) { pts[N - 1].x = w.hold.x; pts[N - 1].y = w.hold.y; }
          for (let j = 1; j < N; j++) { const a = pts[j - 1], b = pts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - seg) / d, wa = j === 1 ? 0 : j === N - 1 ? 0.85 : 0.5; a.x += dx * m * wa; a.y += dy * m * wa; b.x -= dx * m * (1 - wa); b.y -= dy * m * (1 - wa); }
        }
      }
      const e = pts[N - 1], e2 = pts[N - 3]; w.vx = (e.x - w.fx) / Math.max(dt, 0.001); w.vy = (e.y - w.fy) / Math.max(dt, 0.001); w.fx = e.x; w.fy = e.y;
      const want = Math.atan2(-(e.x - e2.x), e.y - e2.y) * 180 / Math.PI, h = Math.min(dt, 0.033);
      const da = ((want - ang + 540) % 360) - 180; av += (190 * da - 15 * av) * h; ang += av * h;
      // thân cần: tay cầm ở dưới-bên cạnh, đầu cần ở con trỏ; nghiêng trễ lại khi vung
      const rs = 318 * k / (ROD[0] * 0.96), ra = Math.atan2(236, 176 * side) * 180 / Math.PI + clamp(bend, -34, 34) * 0.3;
      rod.style.transform = `translate(${w.tx.toFixed(1)}px,${w.ty.toFixed(1)}px) rotate(${ra.toFixed(2)}deg) scale(${rs.toFixed(4)}) translate(${-ROD[0] * ROD[2]}px,${-ROD[1] * ROD[3]}px)`;
      const r = ang * Math.PI / 180, bx = e.x + Math.sin(r) * 18 * k, by = e.y - Math.cos(r) * 18 * k;      // dây chui vào hạt, hạt nối vòng khuyên
      let s = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`; for (let j = 1; j < N - 2; j++) s += `Q${pts[j].x.toFixed(1)} ${pts[j].y.toFixed(1)} ${((pts[j].x + pts[j + 1].x) / 2).toFixed(1)} ${((pts[j].y + pts[j + 1].y) / 2).toFixed(1)}`; s += `Q${pts[N - 2].x.toFixed(1)} ${pts[N - 2].y.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
      set(P1, s, 3.6 * k); set(P2, s, 2.3 * k);
      beads.style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px) rotate(${ang.toFixed(1)}deg) scale(${(LS * k / 1.5).toFixed(4)}) translate(-19.500px,-86px)`;
      // chùm lông bạt ngược hướng bay, rồi đung đưa về chỗ cũ
      const across = w.vx * Math.cos(r) + w.vy * Math.sin(r), air = Math.hypot(w.vx, w.vy);
      const aim = clamp(across * 0.052, -58, 58) + clamp(av * 0.035, -16, 16) + Math.sin(now / 150) * Math.min(5, air / 150) + (w.hold ? Math.sin(now / 42) * 20 : 0);
      sv += (120 * (aim - sw) - 9.5 * sv) * h; sw += sv * h;
      const i = sw > (cur === 1 ? 11 : 17) ? 1 : sw < (cur === 2 ? -13 : -19) ? 2 : 0; if (i !== cur) show(i);
      for (const [j, l] of LURE.entries()) lure[j].style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px) rotate(${(ang + sw - l[5]).toFixed(1)}deg) scale(${(LS * k).toFixed(4)}) translate(${(-l[3] * l[1]).toFixed(1)}px,${(-l[4] * l[2]).toFixed(1)}px)`;
    };
    return w;
  }

  window.KTouch = { Fur, Hand, Wand };
})();
