// Intro: a window covered in foam. A squeegee writes MINA'S through it, wipes a
// band for "Cleaning Services", then pulls the rest off to show the site.
// It plays once per visit. The script in <head> decides whether to play it.
(() => {
  const root = document.documentElement;
  const box = document.getElementById('intro');
  if (!box) return;

  const glass = document.getElementById('intro-glass');
  const foam = document.getElementById('intro-foam');
  const tool = document.getElementById('intro-tool');
  const gx = glass.getContext('2d'), fx = foam.getContext('2d'), tx = tool.getContext('2d');
  const NAVY = '#010056', SKY = '#7db1fe';
  let W, H, raf = 0, running = false;

  // ---- MINA'S as the centre line of each stroke, drawn the way a hand would write it.
  // Units: 1 = letter height. T = stroke width.
  const T = 0.21, h = T / 2;
  const e = 1 - h; // round ends stop here, so every letter is exactly 1 tall
  const LETTERS = [
    [1.16, [['M', h, e], ['L', h, h], ['L', .58, .8], ['L', 1.16 - h, h], ['L', 1.16 - h, e]]],
    [T, [['M', h, h], ['L', h, e]]],
    [1.0, [['M', h, e], ['L', h, h], ['L', e, e], ['L', e, h]]],
    [.98, [['M', h, e], ['L', h, .5], ['Q', h, h, .5, h], ['L', .98 - h, h], ['L', .98 - h, e]], [['M', h, .66], ['L', .98 - h, .66]]],
    [T, [['M', h, h], ['L', h, .3]]],
    [1.02, [['M', 1.02 - h, h], ['L', .33, h], ['Q', h, h, h, .3], ['Q', h, .5, .33, .5], ['L', .69, .5], ['Q', 1.02 - h, .5, 1.02 - h, .7], ['Q', 1.02 - h, e, .69, e], ['L', h, e]]],
  ];
  const GAP = .2;
  const WORD = LETTERS.reduce((w, l) => w + l[0], 0) + GAP * (LETTERS.length - 1);

  // Turns a stroke into evenly spaced points.
  function points(stroke, ox, oy, s) {
    const out = [];
    let x = 0, y = 0;
    const add = (px, py) => out.push([ox + px * s, oy + py * s]);
    for (const [k, a, b, c, d] of stroke) {
      if (k === 'M') add(a, b);
      if (k === 'L') for (let i = 1, n = Math.ceil(Math.hypot(a - x, b - y) * 24); i <= n; i++) add(x + (a - x) * i / n, y + (b - y) * i / n);
      if (k === 'Q') for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; add(u * u * x + 2 * u * t * a + t * t * c, u * u * y + 2 * u * t * b + t * t * d); }
      [x, y] = k === 'Q' ? [c, d] : [a, b];
    }
    return out;
  }

  // ---- Foam
  let bubbles;
  function makeBubbles() { // a few bubble pictures, stamped many times
    bubbles = [0, 1, 2, 3].map(k => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(25, 22, 2, 32, 32, 30);
      g.addColorStop(0, '#fff');
      g.addColorStop(.62, k % 2 ? '#ffffff' : '#f8fbff');
      g.addColorStop(.9, k < 2 ? '#e1ebfa' : '#eef4fd');
      g.addColorStop(1, 'rgba(176,200,236,.35)');
      x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(22, 19, 7, 4, -.7, 0, 7); x.fill();
      return c;
    });
  }
  const blob = (x, y, r) => fx.drawImage(bubbles[Math.random() * 4 | 0], x - r, y - r, r * 2, r * 2);

  function fillFoam() {
    fx.globalCompositeOperation = 'source-over';
    fx.fillStyle = '#f6faff'; fx.fillRect(0, 0, W, H);
    const n = Math.min(16000, W * H / 60), big = Math.max(9, Math.min(W, H) * .022);
    for (let i = 0; i < n; i++) blob(Math.random() * W, Math.random() * H, big * (.16 + Math.random() ** 6 * 1.3));
    // soft swirls left by the sponge
    fx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * W, y = Math.random() * H, r = 50 + Math.random() * 150, a = Math.random() * 6;
      fx.strokeStyle = i % 2 ? 'rgba(255,255,255,.4)' : 'rgba(176,203,240,.16)';
      fx.lineWidth = 18 + Math.random() * 26;
      fx.beginPath(); fx.arc(x, y, r, a, a + 1.8); fx.stroke();
    }
  }

  function paintGlass() {
    const g = gx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#07077a'); g.addColorStop(.5, NAVY); g.addColorStop(1, '#0a0a70');
    gx.fillStyle = g; gx.fillRect(0, 0, W, H);
    gx.save(); gx.translate(W / 2, H / 2); gx.rotate(-.45); // reflections
    gx.fillStyle = 'rgba(125,177,254,.1)';
    for (const [x, w] of [[-.5, .1], [-.34, .03], [.16, .16], [.38, .04]]) gx.fillRect(x * W, -W - H, w * W, 2 * (W + H));
    gx.restore();
  }

  function erase(ctx, x0, y0, x1, y1, w, cap) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#000'; ctx.lineCap = cap || 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  }

  // ---- The squeegee: rubber blade, metal channel, handle
  function drawTool(x, y, angle, blade, fade) {
    tx.clearRect(0, 0, W, H);
    if (fade <= 0) return;
    const k = Math.max(blade, 44), t = Math.max(5, Math.min(14, k * .1)), len = Math.max(90, Math.min(210, k * 1.5));
    tx.save();
    tx.globalAlpha = fade; tx.translate(x, y); tx.rotate(angle);
    tx.shadowColor = 'rgba(1,0,40,.35)'; tx.shadowBlur = 14; tx.shadowOffsetX = 5; tx.shadowOffsetY = 9;
    const bar = (rx, ry, rw, rh, r, color) => { tx.fillStyle = color; tx.beginPath(); tx.roundRect(rx, ry, rw, rh, r); tx.fill(); };
    bar(-t * .95, t * 1.4, t * 1.9, len, t * .9, SKY);           // handle
    bar(-t * .95, t * 1.4 + len * .42, t * 1.9, len * .58, t * .9, '#1b4fb8'); // grip
    tx.shadowColor = 'transparent';
    bar(-t * 1.5, t * .8, t * 3, t * 2.1, t * .4, '#8fa0bd');    // clamp
    bar(-k / 2, t * .1, k, t * 1.15, t * .35, '#cfd8e6');        // channel
    bar(-k / 2, t * .1, k, t * .4, t * .2, '#f4f7fc');           // shine
    bar(-k / 2 - 2, -t * .5, k + 4, t * .65, t * .2, '#15162b'); // rubber
    tx.restore();
  }

  // ---- Timeline
  function build() {
    const s = Math.min(W * (W < 600 ? .9 : .82) / WORD, H * .3, 210);
    const ox = (W - WORD * s) / 2, oy = H * .47 - s * .72;
    const steps = [];
    let x = ox;
    for (const [w, ...strokes] of LETTERS) {
      for (const st of strokes) steps.push({ pts: points(st, x, oy, s), width: T * s });
      x += (w + GAP) * s;
    }
    const by = oy + s * 1.56, bh = s * .46;
    return { s, ox, oy, steps, by, bh, right: ox + WORD * s };
  }

  function label(p) { // printed on the glass, so it appears as the foam comes off
    gx.save();
    gx.font = `600 ${p.bh * .56}px Saira,Arial,sans-serif`;
    if ('fontStretch' in gx) gx.fontStretch = 'expanded';
    gx.textBaseline = 'middle'; gx.textAlign = 'left'; gx.fillStyle = '#fff';
    const chars = [...'CLEANING SERVICES'], widths = chars.map(c => gx.measureText(c).width);
    const pad = p.bh * .42, room = p.right - p.ox - pad * 2 - widths.reduce((a, b) => a + b, 0);
    let x = p.ox + pad;
    chars.forEach((c, i) => { gx.fillText(c, x, p.by + p.bh * .04); x += widths[i] + room / (chars.length - 1); });
    gx.restore();
  }

  function play() {
    cancelAnimationFrame(raf);
    running = true;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = box.clientWidth; H = box.clientHeight;
    for (const [c, x] of [[glass, gx], [foam, fx], [tool, tx]]) { c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    if (!bubbles) makeBubbles();
    const p = build();
    paintGlass(); label(p); fillFoam();

    const length = q => q.reduce((d, a, i) => i ? d + Math.hypot(a[0] - q[i - 1][0], a[1] - q[i - 1][1]) : 0, 0);
    const total = p.steps.reduce((d, st) => d + (st.len = length(st.pts)), 0);
    const WRITE = 3300, HOP = 55, BAND = 620, HOLD = 750, PULL = 620, LAG = 210;
    let t = 450;
    for (const st of p.steps) { st.t0 = t; st.t1 = t + Math.max(90, WRITE * st.len / total); t = st.t1 + HOP; }
    const band0 = t + 80, band1 = band0 + BAND, pull0 = band1 + HOLD;
    const cols = W < 600 ? 2 : 3, cw = W / cols, end = pull0 + PULL + LAG * (cols - 1);

    const ease = v => v < .5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2;
    const clamp = v => Math.max(0, Math.min(1, v));
    const drips = [], done = p.steps.map(() => 0), colY = Array(cols).fill(-40);
    let bandX = p.ox, angle = 0, start = 0, last = 0;

    const lump = (x, y, w) => { // foam pushed to the side of the blade
      for (const side of [-1, 1]) if (Math.random() < .55) {
        const off = w * .5 + 1 + Math.random() * 2;
        blob(x + Math.cos(angle) * off * side, y + Math.sin(angle) * off * side, 1.5 + Math.random() * Math.max(2, w * .085));
      }
    };

    function frame(now) {
      if (!start) start = last = now;
      const ms = now - start, dt = Math.min(50, now - last); last = now;
      let tip = null;

      // 1. write the name
      p.steps.forEach((st, i) => {
        if (ms < st.t0 || done[i] >= st.pts.length - 1) return;
        const to = clamp((ms - st.t0) / (st.t1 - st.t0)) * (st.pts.length - 1);
        for (let k = done[i]; k < Math.floor(to); k++) {
          const [ax, ay] = st.pts[k], [bx, by] = st.pts[k + 1];
          const want = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
          angle = k === 0 ? want : angle + Math.atan2(Math.sin(want - angle), Math.cos(want - angle)) * .5;
          erase(fx, ax, ay, bx, by, st.width);
          lump(ax, ay, st.width);
          tip = [bx, by, angle, st.width * 1.6];
        }
        done[i] = Math.floor(to);
        if (done[i] >= st.pts.length - 1) {
          const [ex, ey] = st.pts[st.pts.length - 1];
          // tidy stray foam that landed inside the letters written so far
          p.steps.slice(0, i + 1).forEach(o => { for (let k = 1; k < o.pts.length; k++) erase(fx, ...o.pts[k - 1], ...o.pts[k], o.width * .9); });
          if (ey > p.oy + p.s * .8 && Math.random() < .8) drips.push({ x: ex, y: ey + st.width * .4, left: p.s * (.12 + Math.random() * .2), v: .03 + Math.random() * .03 });
        }
      });

      // 2. one swipe for the line underneath
      if (ms >= band0 && ms < band1 + 40) {
        const nx = p.ox + (p.right - p.ox) * ease(clamp((ms - band0) / BAND));
        erase(fx, bandX, p.by, nx, p.by, p.bh, 'butt');
        angle = Math.PI / 2;
        for (let k = 0; k < 3; k++) lump(bandX + Math.random() * (nx - bandX), p.by, p.bh);
        bandX = Math.max(p.ox, nx - 2); tip = [nx, p.by, angle, p.bh * 1.12];
      }

      // water running down from the letters
      if (ms < pull0) for (const d of drips) if (d.left > 0) {
        const v = Math.min(d.left, d.v * dt); erase(fx, d.x, d.y, d.x, d.y + v, Math.max(1.6, p.s * .018)); d.y += v; d.left -= v;
      }

      // 3. pull everything off, one column after another
      if (ms >= pull0) {
        if (!box.classList.contains('open')) box.classList.add('open');
        for (let c = 0; c < cols; c++) {
          const v = clamp((ms - pull0 - c * LAG) / PULL);
          if (v <= 0) continue;
          const y = -40 + (H + 80) * ease(v), cx = (c + .5) * cw;
          for (const ctx of [fx, gx]) erase(ctx, cx, colY[c], cx, y, cw + 3, 'butt');
          colY[c] = y - 2;
          if (v < 1) tip = [cx, y, Math.PI, cw * 1.02];
        }
      }

      if (tip) drawTool(...tip, 1);
      else if (ms > band1 && ms < pull0) drawTool(p.right + (ms - band1 - 40) * .25, p.by, Math.PI / 2, p.bh * 1.12, 1 - (ms - band1) / 320);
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
    for (const c of [glass, foam, tool]) c.width = c.height = 0; // free the memory
  }

  function begin() {
    root.classList.add('intro');
    scrollTo({ top: 0, behavior: 'instant' });
    const font = document.fonts ? document.fonts.load('600 40px Saira') : Promise.resolve();
    Promise.race([font, new Promise(r => setTimeout(r, 700))]).then(play, play);
  }

  box.addEventListener('click', finish);
  addEventListener('keydown', e => { if (running && e.key !== 'Tab') finish(); });
  addEventListener('resize', () => { if (running && Math.abs(box.clientWidth - W) > 2) finish(); });
  document.getElementById('replay').addEventListener('click', begin);
  if (root.classList.contains('intro')) begin();
})();
