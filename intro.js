// Intro: a fogged-up window at night. A squeegee wipes MINA'S through the condensation,
// wipes a strip for "Cleaning Services", then clears the whole window and shows the site.
// It plays once per visit. The script in <head> decides whether to play it.
//
// How it is drawn: `mask` records where the fog has been wiped, `water` holds the drops,
// `sign` holds the lettering. A WebGL shader combines them with the photo of the view.
(() => {
  const root = document.documentElement;
  const box = document.getElementById('intro');
  if (!box) return;

  const glass = document.getElementById('intro-glass');
  const TOOLS = {
    // blade = blade width, edge = top of the rubber, both as a share of the picture's width
    small: { el: document.getElementById('tool-small'), src: 'images/squeegee-small.webp', w: 340, h: 650, blade: 320 / 340, edge: 9 / 340 },
    wide: { el: document.getElementById('tool-wide'), src: 'images/squeegee-wide.webp', w: 832, h: 390, blade: 818 / 832, edge: 9 / 832 },
  };
  const canvas = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [mask, mx] = canvas(), [water, wx] = canvas(), [sign, sx] = canvas();
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => v < .5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let W, H, raf = 0, running = false, gl, uni, tex, images;

  // ---- Shader
  const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uView, uSoft, uMask, uWater, uGrain, uSign;
uniform vec2 uSize, uFit, uPos;
uniform float uFocus;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 3.) * .17; }
vec2 fit(vec2 uv){ return clamp((uv - .5) * uFit + uPos, .002, .998); }

vec3 view(vec2 uv, float blur){           // the city, a little out of focus behind the glass
  vec2 q = fit(uv); vec3 c = vec3(0.); float n = 0.;
  if (blur < .05) return texture(uView, q).rgb;
  vec2 r = blur * uFit / uSize;
  for (int i = 0; i < 14; i++) {
    float a = float(i) * 2.39996, d = sqrt((float(i) + .5) / 14.);
    vec3 s = textureLod(uView, clamp(q + vec2(cos(a), sin(a)) * d * r, .002, .998), log2(1. + blur * .5)).rgb;
    float w = 1. + 5. * pow(max(s.r, max(s.g, s.b)), 4.); // lights spread into discs, like a lens
    c += s * w; n += w;
  }
  return c / n;
}

void main(){
  vec2 px = v * uSize;
  float soft = mix(2.6, 0., uFocus);

  // where the fog has been wiped, plus the slope of its edge
  vec2 wob = (vec2(noise(px * .35), noise(px * .35 + 40.)) - .5) * 2.2 / uSize;
  float c = texture(uMask, v + wob).r, a = 0.; vec2 g = vec2(0.);
  for (int i = 0; i < 8; i++) { float t = float(i) * .7854; vec2 d = vec2(cos(t), sin(t));
    float m = texture(uMask, v + d * 2.6 / uSize).r; a += m / 8.; g += d * m / 4.; }

  // clean glass
  float swept = texture(uMask, v).g;
  vec3 clean = c > .002 ? view(v + g * .012, soft) * mix(.72, 1., swept) : vec3(0.);
  vec2 lit = v - vec2(.24, .1);
  clean += vec3(.030, .042, .066) * exp(-dot(lit, lit) * 5.);                          // room light on the glass
  float shine = smoothstep(.0, .02, sin((v.x * uSize.x + v.y * uSize.y * .55) / uSize.x * 5.2 + 1.1) - .86);
  clean += vec3(.020, .026, .036) * shine;

  // fog: the view scattered into a glow, a grey haze, and thousands of tiny drops
  float big = fbm(px / 210.), fine = fbm(px / 38. + 9.);
  float dense = .66 + .22 * (big - .5) + .10 * (fine - .5) + .07 * smoothstep(.55, 1., v.y);
  vec4 gr = texture(uGrain, px / 512.), gr2 = texture(uGrain, px / 331. + .37);
  vec3 glow = texture(uSoft, fit(v)).rgb;
  float lamp = 1.08 - .34 * length((v - vec2(.38, .22)) * vec2(1., .9));
  vec3 haze = vec3(.83, .875, .925) * lamp;
  vec3 fog = mix(glow * 1.5, haze, dense);
  float tiny = (gr.b - .5) * .6 + (gr2.b - .5) * .4;
  fog *= 1. + tiny * .20;
  fog += dot(gr.rg - .5, vec2(-.7, -.9)) * .085 * gr.a;

  // the lettering on the glass
  vec4 s = texture(uSign, v), sh = texture(uSign, v - vec2(1.5, 2.5) / uSize);
  float ink = max(s.r, s.g * swept), dark = max(sh.r, sh.g * swept);
  float halo = texture(uSign, v - vec2(4., 7.) / uSize).g * swept;
  clean *= 1. - swept * (.22 + .25 * halo) * uFocus;
  clean = mix(clean, clean * .45, dark * .8);
  clean = mix(clean, vec3(.965, .98, 1.) * (1.02 - .12 * v.y), ink);

  vec3 col = mix(fog, clean, c);

  // water pushed into a ridge along the edge of each wipe
  float ridge = a * (1. - a) * 4.;
  col = mix(col, view(v + g * .03, 1.5) * 1.05 + .03, ridge * .30 * (1. - swept));
  col += ridge * (dot(g, vec2(.55, .8)) * .30) * (1. - swept * .7);

  // drops: each one is a small lens that shows the view upside down
  vec4 d = texture(uWater, v), ds = texture(uWater, v - vec2(1., 2.2) / uSize);
  col *= 1. - .30 * smoothstep(.3, .9, ds.a) * (1. - smoothstep(.2, .6, d.a));
  float in_ = smoothstep(.35, .75, d.a);
  if (in_ > 0.) {
    vec2 n = (d.rg - .5) * 2.; float e = clamp(length(n), 0., 1.);
    vec3 lens = view(v - n * vec2(.16, .22) * (.4 + e), 2.) * 1.25;
    lens += haze * mix(.20, .05, c);
    lens *= 1. - .62 * pow(e, 3.) * (.65 - .5 * n.y);
    lens += vec3(.9, .95, 1.) * smoothstep(.38, .08, length(n - vec2(-.38, -.5))) * .85;  // lamp glint
    lens += vec3(.35, .42, .52) * smoothstep(.55, 1., e) * smoothstep(.1, .9, n.y) * .55; // light through the bottom
    col = mix(col, lens, in_);
  }

  vec2 q = v - .5; col *= 1. - .42 * dot(q, q);
  col += (hash(px + .5) - .5) * .014;
  o = vec4(col, 1.);
}`;

  function setupGL() {
    gl = glass.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    uni = n => gl.getUniformLocation(prog, n);
    tex = ['uView', 'uSoft', 'uMask', 'uWater', 'uGrain', 'uSign'].map((n, i) => {
      gl.uniform1i(uni(n), i); gl.activeTexture(gl.TEXTURE0 + i);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      const wrap = n === 'uGrain' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, n === 'uView' || n === 'uGrain' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      return t;
    });
    upload(0, images.view, true); upload(1, images.fog); upload(4, grain(), true);
    return true;
  }
  function upload(i, src, mips) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  }

  // ---- Water. A drop stores the direction its surface faces (red, green) and its height (blue).
  const drops = [0, 1, 2, 3].map(k => {
    const [c, x] = canvas(), n = 48; c.width = c.height = n;
    const im = x.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * 2 - 1, v = (j + .5) / n * 2 - 1, th = Math.atan2(v, u);
      const r = Math.hypot(u, v) / (.86 + .07 * Math.sin(th * 2 + k * 1.7) + .05 * Math.sin(th * 3 + k * 2.9));
      const q = (j * n + i) * 4, e = Math.min(1, r) ** 1.6 / Math.max(.001, Math.hypot(u, v));
      im.data.set([127.5 + 127 * u * e, 127.5 + 127 * v * e, 255 * Math.sqrt(Math.max(0, 1 - r * r)), 255 * clamp((1 - r) * 5)], q);
    }
    x.putImageData(im, 0, 0);
    return c;
  });
  const drop = (ctx, x, y, r, tall = 1) => ctx.drawImage(drops[Math.random() * 4 | 0], x - r, y - r * tall, r * 2, r * 2 * tall);
  const pop = (x, y, r) => { wx.save(); wx.globalCompositeOperation = 'destination-out'; wx.beginPath(); wx.ellipse(x, y, r, r * 1.5, 0, 0, 7); wx.fill(); wx.restore(); };

  function grain() { // a tile of fine condensation
    const [c, x] = canvas(); c.width = c.height = 512;
    x.fillStyle = 'rgb(128,128,110)'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) {
      const r = .7 + Math.random() ** 4 * 2.1, px = Math.random() * 512, py = Math.random() * 512;
      for (const ox of px < 4 ? [0, 512] : [0]) for (const oy of py < 4 ? [0, 512] : [0]) drop(x, px + ox, py + oy, r);
    }
    return c;
  }

  const WORD = 5.42; // width of MINA'S, in letter units
  // ---- MINA'S as squeegee pulls: straight pulls with flat ends, one curved pull for the S.
  function layout() {
    const tall = clamp((H / W - .8) / .8); // taller letters on phones
    const u = Math.min(W * .85 / WORD, H * .34), s = u * (1 + .45 * tall), t = u * .285;
    const ox = (W - u * WORD) / 2, oy = H * (.44 - .02 * tall) - s * .62, pulls = [];
    let x = ox;
    const line = (x0, y0, x1, y1, over = 0) => { // points along a pull; `over` runs past the ends so they can be cut flat
      const L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L, n = Math.ceil((L + over * 2) / 3), pts = [];
      for (let i = 0; i <= n; i++) { const d = -over + (L + over * 2) * i / n; pts.push([x + x0 + dx * d, oy + y0 + dy * d]); }
      pulls.push({ pts, w: t });
    };
    const wM = 1.2 * u, wN = .98 * u, wA = 1.08 * u, wS = .88 * u, gap = (WORD * u - wM - wN - wA - wS - t * 2) / 4.45, h = t / 2;
    const foot = run => { let x = h; for (let i = 0; i < 6; i++) x = h * Math.hypot(run(x), s) / s; return x; }; // keeps slanted pulls inside the letter
    const M = foot(x => wM / 2 - x), N = foot(x => wN - x * 2), A = foot(x => wA / 2 - x);
    line(h, 0, h, s); line(M, 0, wM / 2, s, t); line(wM - M, 0, wM / 2, s, t); line(wM - h, 0, wM - h, s); x += wM + gap;
    line(h, 0, h, s); x += t + gap;
    line(h, 0, h, s); line(N, 0, wN - N, s, t); line(wN - h, 0, wN - h, s); x += wN + gap * .7;
    line(wA / 2, 0, A, s, t); line(wA / 2, 0, wA - A, s, t); line(wA * .27, s * .7, wA * .73, s * .7); pulls[pulls.length - 1].w = t * .78; x += wA + gap * .75;
    line(h, 0, h, s * .34); pulls[pulls.length - 1].quiet = true; x += t + gap;
    const r = (s - t) / 4, rx = Math.min(r, (wS - t) / 2), S = [];
    for (let i = 0; i <= 14; i++) S.push([wS - h * .4 - (wS - h * .4 - h - rx) * i / 14, h]);
    for (let i = 1; i <= 30; i++) { const a = -Math.PI / 2 - Math.PI * i / 30; S.push([h + rx + Math.cos(a) * rx, h + r + Math.sin(a) * r]); }
    for (let i = 1; i <= 12; i++) S.push([h + rx + (wS - t - rx * 2) * i / 12, s / 2]);
    for (let i = 1; i <= 30; i++) { const a = -Math.PI / 2 + Math.PI * i / 30; S.push([wS - h - rx + Math.cos(a) * rx, s / 2 + r + Math.sin(a) * r]); }
    for (let i = 1; i <= 14; i++) S.push([wS - h - rx - (wS - h - rx - h * .4) * i / 14, s - h]);
    pulls.push({ pts: S.map(([a, b]) => [x + a, oy + b]), w: t, curve: true });

    for (const p of pulls) {
      p.len = 0; p.path = new Path2D(); p.path.moveTo(...p.pts[0]);
      for (let i = 1; i < p.pts.length; i++) { p.len += Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]); p.path.lineTo(...p.pts[i]); }
      // hairline marks the rubber leaves behind
      p.marks = Array.from({ length: 4 }, () => [rnd(-.44, .44) * p.w, rnd(.06, .2), rnd(.5, 1.3)]);
    }
    const bh = Math.max(30, u * .46);
    return { u, s, t, ox, oy, pulls, right: ox + u * WORD, by: oy + s + Math.max(28, u * .3) + bh / 2, bh };
  }

  function paintSign(p) { // red: Cleaning Services, green: MINA'S (shown once the window is clear)
    sx.clearRect(0, 0, W, H); sx.fillStyle = '#000'; sx.fillRect(0, 0, W, H);
    sx.save(); sx.beginPath(); sx.rect(0, p.oy, W, p.s); sx.clip();
    sx.strokeStyle = '#0f0'; sx.lineJoin = 'round';
    for (const q of p.pulls) { sx.lineWidth = q.w; sx.stroke(q.path); }
    sx.restore();
    let size = p.bh * .6;
    const chars = [...'CLEANING SERVICES'];
    const font = () => { sx.font = `600 ${size}px Saira,Arial,sans-serif`; if ('fontStretch' in sx) sx.fontStretch = 'expanded'; };
    font();
    const pad = p.bh * .3, full = p.right - p.ox - pad * 2, measure = () => chars.map(c => sx.measureText(c).width);
    let ws = measure(), sum = ws.reduce((a, b) => a + b, 0);
    if (sum > full * .86) { size *= full * .86 / sum; font(); ws = measure(); sum = ws.reduce((a, b) => a + b, 0); }
    const step = (full - sum) / (chars.length - 1);
    sx.textBaseline = 'middle'; sx.fillStyle = '#f00';
    let x = p.ox + pad;
    chars.forEach((c, i) => { sx.fillText(c, x, p.by + size * .06); x += ws[i] + step; });
  }

  function paintFog() { // a few old runs and beads, so the glass looks lived with
    mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
    wx.clearRect(0, 0, W, H);
    const area = W * H;
    for (let i = 0, n = area / 2300; i < n; i++) drop(wx, Math.random() * W, Math.random() * H, .8 + Math.random() ** 5 * 2.6, rnd(1, 1.25));
    for (let i = 0, n = 5 + W / 130; i < n; i++) {
      let x = Math.random() * W, y = Math.random() < .5 ? 0 : Math.random() * H * .8; const end = y + rnd(.08, .4) * H, w = rnd(1.4, 3);
      mx.lineCap = 'round';
      while (y < end) {
        const nx = x + rnd(-.7, .7), ny = y + 4;
        mx.strokeStyle = `rgba(255,0,0,${rnd(.25, .6)})`; mx.lineWidth = w * rnd(.7, 1.1);
        mx.beginPath(); mx.moveTo(x, y); mx.lineTo(nx, ny); mx.stroke();
        if (Math.random() < .13) drop(wx, nx, ny, rnd(.7, w * .6));
        x = nx; y = ny;
      }
      drop(wx, x, y, w * 1.15, 1.35);
    }
  }

  function wipe(p, from, to, color) { // clears fog and water along part of a pull
    const a = Math.max(0, from - 2), path = new Path2D();
    path.moveTo(...p.pts[a]);
    for (let i = a + 1; i <= to; i++) path.lineTo(...p.pts[i]);
    mx.strokeStyle = color; mx.lineCap = 'butt'; mx.lineJoin = 'round'; mx.lineWidth = p.w; mx.stroke(path);
    wx.save(); wx.globalCompositeOperation = 'destination-out'; wx.lineCap = 'butt'; wx.lineJoin = 'round'; wx.lineWidth = p.w + 2; wx.stroke(path); wx.restore();
    for (const [off, alpha, w] of p.marks || []) {
      mx.strokeStyle = `rgba(0,0,0,${alpha})`; mx.lineWidth = w; mx.beginPath();
      for (let i = Math.max(1, from); i <= to; i++) {
        const [x0, y0] = p.pts[i - 1], [x1, y1] = p.pts[i], L = Math.hypot(x1 - x0, y1 - y0) || 1;
        const nx = -(y1 - y0) / L * off, ny = (x1 - x0) / L * off;
        if (i === Math.max(1, from)) mx.moveTo(x0 + nx, y0 + ny);
        mx.lineTo(x1 + nx, y1 + ny);
      }
      mx.stroke();
    }
  }

  // ---- Squeegee pictures, moved with CSS. lift = how far off the glass it is.
  function place(name, x, y, angle, blade, lift, alpha = 1) {
    for (const k in TOOLS) TOOLS[k].el.style.opacity = k === name ? alpha : 0;
    if (!name) return;
    const t = TOOLS[name], w = blade / t.blade * (1 + lift * .10), h = w * t.h / t.w, edge = w * t.edge, d = Math.min(w, h);
    const [shade, tool] = t.el.children, sh = d * (.05 + lift * .16);
    t.el.style.width = w + 'px'; t.el.style.height = h + 'px';
    const at = (dx, dy) => `translate(${x - w / 2 + dx}px,${y - edge + dy}px) rotate(${angle}rad)`;
    for (const e of [shade, tool]) e.style.transformOrigin = `50% ${edge}px`;
    shade.style.transform = at(sh * .7, sh); shade.style.opacity = .62 - lift * .25;
    tool.style.transform = at(0, -lift * d * .06);
  }

  // ---- Timeline
  function play() {
    cancelAnimationFrame(raf);
    W = box.clientWidth; H = box.clientHeight;
    if (!gl && !setupGL()) return finish();
    const res = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / (W * H))), fine = Math.min(res, Math.sqrt(1.1e6 / (W * H)));
    glass.width = W * res; glass.height = H * res; gl.viewport(0, 0, glass.width, glass.height);
    for (const [c, x] of [[mask, mx], [water, wx], [sign, sx]]) { c.width = W * fine; c.height = H * fine; x.setTransform(fine, 0, 0, fine, 0, 0); }
    const iw = images.view.width, ih = images.view.height, k = Math.max(W / iw, H / ih), fw = W / iw / k, fh = H / ih / k;
    gl.uniform2f(uni('uSize'), W, H); gl.uniform2f(uni('uFit'), fw, fh);
    gl.uniform2f(uni('uPos'), .53, Math.max(fh / 2, Math.min(1 - fh / 2, .285)));
    const focus = uni('uFocus');

    const p = layout();
    paintFog(); paintSign(p); upload(5, sign);
    let dirty = true;

    // timing of every pull
    const WRITE = 3300, HOP = 105;
    const total = p.pulls.reduce((d, q) => d + q.len, 0);
    let t = 900;
    for (const q of p.pulls) { q.t0 = t; q.t1 = t + 110 + (WRITE - 110 * p.pulls.length) * q.len / total; t = q.t1 + HOP; }
    const row = (x0, y0, x1, y1, w, t0, t1) => {
      const n = 60, pts = Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
      return { pts, w, t0, t1, len: Math.hypot(x1 - x0, y1 - y0) };
    };
    const band = row(p.ox, p.by, p.right, p.by, p.bh, t + 160, t + 860);
    band.marks = [[-.3 * p.bh, .1, 1], [.38 * p.bh, .14, 1]];
    const sweep0 = band.t1 + 720, across = W > H, n = across ? 3 : 2, size = (across ? H : W) / n, each = across ? 560 : 640;
    const sweeps = Array.from({ length: n }, (_, i) => {
      const c = (i + .5) * size, t0 = sweep0 + i * (each + (across ? 70 : 130));
      return across ? row(i % 2 ? W : 0, c, i % 2 ? 0 : W, c, size + 6, t0, t0 + each) : row(c, 0, c, H, size + 6, t0, t0 + each);
    });
    const clear = sweeps[n - 1].t1, out = clear + 1150, end = out + 650;
    const inside = (x, y, not) => p.pulls.some(q => { if (q === not) return false; mx.lineWidth = q.w; return mx.isPointInStroke(q.path, x * fine, y * fine) && y > p.oy && y < p.oy + p.s; });
    mx.lineCap = 'butt';

    const all = [...p.pulls, band, ...sweeps];
    all.forEach(q => { q.at = 0; });
    const runs = [];
    const run = (x, y, r, far) => runs.push({ x, y, r, end: y + far, v: 0, wait: rnd(60, 700) });
    const dirAt = (q, i) => { const a = q.pts[Math.max(0, i - 2)], b = q.pts[Math.min(q.pts.length - 1, i + 2)]; return Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; };
    let start = 0, last = 0, count = 0;

    function advance(q, ms) {
      const n = q.pts.length - 1, to = Math.round(ease(clamp((ms - q.t0) / (q.t1 - q.t0))) * n);
      if (ms < q.t0 || to <= q.at) return;
      const letter = p.pulls.includes(q), sweep = sweeps.includes(q);
      if (letter) { for (const c of [mx, wx]) { c.save(); c.beginPath(); c.rect(0, p.oy, W, p.s); c.clip(); } }
      wipe(q, q.at, to, sweep ? '#ff0' : '#f00');
      if (letter) for (const c of [mx, wx]) c.restore();
      dirty = true;

      for (let i = q.at + 1; i <= to; i++) { // beads left along both sides of the blade
        const [x, y] = q.pts[i], a = dirAt(q, i);
        for (const side of sweep ? [1] : [-1, 1]) if (Math.random() < (sweep ? .0 : .42)) {
          const off = (q.w / 2 + rnd(.4, 2.2)) * side, bx = x + Math.cos(a) * off, by = y + Math.sin(a) * off;
          if (letter && (by < p.oy || by > p.oy + p.s || inside(bx, by, q))) continue;
          drop(wx, bx, by, rnd(.8, 1) * (1 + Math.random() ** 3 * p.t * .045));
        }
      }
      q.at = to;
      if (to < n) return;
      if (letter) { // water collects where the blade lifts, and some of it runs
        const last = q.pts[n], a = dirAt(q, n), down = Math.abs(Math.cos(a)) > .5, foot = down ? Math.min(last[1], p.oy + p.s) : last[1];
        for (let i = 0; i < 9; i++) {
          const o = rnd(-.5, .5) * q.w, bx = down ? last[0] + o : last[0] + Math.sin(-a) * 2, by = down ? foot + rnd(.5, 2.5) : last[1] + o;
          if (!inside(bx, by)) drop(wx, bx, by, rnd(.9, 1.2 + p.t * .035), 1.15);
        }
        if (down && !q.quiet) for (let i = 0; i < (Math.random() < .55 ? 2 : 1); i++) run(last[0] + rnd(-.42, .42) * q.w, foot + 2, rnd(1.7, 2.1) * (.75 + p.t / 110), p.s * rnd(.12, .55));
      } else if (q === band) {
        for (let i = 0; i < 7; i++) run(rnd(p.ox, p.right), p.by + p.bh / 2 + 1, rnd(1.6, 2.6), H * rnd(.04, .2));
      }
    }

    function flow(dt, ms) {
      for (const d of runs) {
        if ((d.wait -= dt) > 0 || d.y >= d.end) continue;
        d.v = Math.min(.17, d.v + dt * .00022) * (Math.random() < .04 ? .35 : 1); // sticks and slips
        const ny = Math.min(d.end, d.y + d.v * dt), nx = d.x + rnd(-.25, .25) * d.v * 8;
        pop(d.x, d.y, d.r + 1);
        if (Math.random() < .07) drop(wx, d.x, d.y - d.r, rnd(.6, d.r * .45));
        mx.strokeStyle = 'rgba(255,0,0,.85)'; mx.lineCap = 'round'; mx.lineWidth = d.r * 1.35;
        mx.beginPath(); mx.moveTo(d.x, d.y); mx.lineTo(nx, ny); mx.stroke();
        d.x = nx; d.y = ny; wx.drawImage(drops[0], nx - d.r, ny - d.r * 1.4, d.r * 2, d.r * 2.8);
        dirty = true;
      }
      if (ms > sweep0) runs.length = 0;
    }

    function moveTool(ms) {
      const pose = (q, i) => { const [x, y] = q.pts[i]; return { x, y, a: dirAt(q, i), w: q.w * (sweeps.includes(q) ? 1.03 : 1.1) }; };
      const now = all.findIndex(q => ms <= q.t1), q = all[now];
      if (!q) return place(null);
      const sweep = sweeps.includes(q), name = sweep ? 'wide' : 'small';
      if (ms >= q.t0) { const o = pose(q, q.at); return place(name, o.x, o.y, o.a, o.w, 0); }
      const to = pose(q, 0), first = q === sweeps[0];
      if (now === 0 || first) { // flies in from outside the window
        const from = now === 0 ? { x: W * .5, y: H + p.s * 1.4, a: .5 } : across ? { x: -size * .9, y: to.y - size * .4, a: to.a } : { x: to.x, y: -size, a: to.a };
        const t0 = first ? sweep0 - 330 : 60, v = 1 - (1 - clamp((ms - t0) / (q.t0 - t0))) ** 3;
        if (first && ms < t0) { // small one leaves
          const b = pose(band, band.pts.length - 1), g = clamp((ms - band.t1) / 380) ** 1.6;
          return place('small', b.x + g * (W - b.x + p.bh * 3), b.y + g * 40, b.a, b.w, Math.min(1, g * 4));
        }
        return place(name, from.x + (to.x - from.x) * v, from.y + (to.y - from.y) * v, from.a + (to.a - from.a) * v, to.w, 1 - v ** 3);
      }
      const b = all[now - 1], from = pose(b, b.pts.length - 1), v = ease(clamp((ms - b.t1) / (q.t0 - b.t1)));
      const turn = Math.atan2(Math.sin(to.a - from.a), Math.cos(to.a - from.a));
      place(name, from.x + (to.x - from.x) * v, from.y + (to.y - from.y) * v, from.a + turn * v, from.w + (to.w - from.w) * v, Math.sin(v * Math.PI));
    }

    function frame(now) {
      if (!start) start = last = now;
      const ms = now - start, dt = Math.min(50, now - last); last = now;
      if (++count === 25 && ms / 25 > 30) { glass.width = W * res * .6; glass.height = H * res * .6; gl.viewport(0, 0, glass.width, glass.height); } // slow device: draw fewer pixels
      for (const q of all) advance(q, ms);
      flow(dt, ms); moveTool(ms);
      if (dirty) { upload(2, mask); upload(3, water); dirty = false; }
      gl.uniform1f(focus, ease(clamp((ms - sweep0 - 300) / (clear - sweep0 + 300))));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (ms > out && !box.classList.contains('open')) box.classList.add('open');
      if (ms < end) raf = requestAnimationFrame(frame); else finish();
    }
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    root.classList.remove('intro');
    box.classList.remove('open');
    for (const c of [glass, mask, water, sign]) c.width = c.height = 1; // free the memory
  }

  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function begin() {
    running = true;
    place(null);
    root.classList.add('intro');
    scrollTo({ top: 0, behavior: 'instant' });
    const late = new Promise((_, no) => setTimeout(no, 4000)); // slow connection: go straight to the site
    const ready = images ? Promise.resolve() : Promise.all([load('images/view.jpg'), load('images/view-fog.jpg'), ...Object.values(TOOLS).map(t => load(t.src))]).then(([view, fog]) => {
      images = { view, fog };
      for (const t of Object.values(TOOLS)) for (const e of t.el.children) { e.style.setProperty('--img', `url(${t.src})`); }
    });
    const font = document.fonts ? Promise.race([document.fonts.load('600 40px Saira'), new Promise(r => setTimeout(r, 700))]).catch(() => {}) : 0;
    Promise.race([Promise.all([ready, font]), late]).then(() => running && play()).catch(finish);
  }

  glass.addEventListener('webglcontextlost', () => { gl = null; finish(); });
  box.addEventListener('click', finish);
  addEventListener('keydown', e => { if (running && e.key !== 'Tab') finish(); });
  addEventListener('resize', () => { if (running && W && Math.abs(box.clientWidth - W) > 2) finish(); });
  document.getElementById('replay').addEventListener('click', begin);
  if (root.classList.contains('intro')) begin();
})();
