// ---------- Quote form: writes an email for the visitor to send ----------
(() => {
  const EMAIL = 'minascleaningservices19@gmail.com';
  const form = document.getElementById('quote-form');
  const after = document.getElementById('after');
  const text = document.getElementById('after-text');
  const copy = document.getElementById('copy');

  // "Pick a service" links choose that service in the form.
  document.querySelectorAll('[data-service]').forEach(a =>
    a.addEventListener('click', () => { form.elements.Service.value = a.dataset.service; }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements;
    const body = [
      `Name: ${f.Name.value.trim()}`,
      `Phone: ${f.Phone.value.trim()}`,
      `Service: ${f.Service.value}`,
      `City: ${f.City.value.trim()}`,
      f.Details.value.trim() && `\n${f.Details.value.trim()}`,
    ].filter(Boolean).join('\n');
    const subject = `Quote request: ${f.Service.value}, ${f.City.value.trim()}`;
    text.textContent = body;
    after.hidden = false;
    after.focus();
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      copy.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(text);
      copy.textContent = 'Selected, now copy it';
    }
    setTimeout(() => { copy.textContent = 'Copy my request'; }, 2500);
  });
})();

// ---------- Washable surface in the hero ----------
(() => {
  const stage = document.getElementById('stage');
  const clean = document.getElementById('clean');
  const dirt = document.getElementById('dirt');
  const cx = clean.getContext('2d'), dx = dirt.getContext('2d');
  if (!cx || !dx) return;
  document.getElementById('wash').hidden = false;

  const hint = document.getElementById('wash-hint');
  const allBtn = document.getElementById('wash-all');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, R, seed, surface = 'driveway', raf = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const range = (a, b) => a + rnd() * (b - a);

  function speckle(c, n, colors, min, max) {
    for (let i = 0; i < n; i++) {
      c.fillStyle = colors[(rnd() * colors.length) | 0];
      const s = range(min, max);
      c.fillRect(rnd() * W, rnd() * H, s, s);
    }
  }
  function blotch(c, x, y, r, rgb, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(.6, `rgba(${rgb},${a * .6})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const density = k => Math.round(W * H * k);

  const surfaces = {
    driveway: {
      hint: 'Drag across the driveway to wash it.',
      clean() {
        cx.fillStyle = '#d3d6d1'; cx.fillRect(0, 0, W, H);
        for (let i = 0; i < 30; i++) blotch(cx, rnd() * W, rnd() * H, range(80, 220), '255,255,255', .22);
        speckle(cx, density(.05), ['rgba(90,100,95,.25)', 'rgba(255,255,255,.6)', 'rgba(130,130,120,.3)'], .6, 1.9);
        // Phone number, painted on like a parking stencil
        const size = Math.min(W * .115, H * .5);
        cx.font = `800 ${size}px "Barlow Condensed","Arial Narrow",sans-serif`;
        cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = '#0d4f36';
        cx.fillText('(877) 940-MINA', W / 2, H * .52);
        speckle(cx, density(.012), ['rgba(211,214,209,.75)'], .6, 2);
        joints(cx, 'rgba(70,78,73,.55)', 'rgba(255,255,255,.7)');
      },
      dirt() {
        dx.fillStyle = 'rgba(82,78,68,.86)'; dx.fillRect(0, 0, W, H);
        for (let i = 0; i < 46; i++) blotch(dx, rnd() * W, rnd() * H, range(50, 190), rnd() < .5 ? '45,42,36' : '120,112,94', .4);
        for (const y of [.24, .8]) { // tire marks
          dx.save(); dx.translate(0, H * y); dx.rotate(-.025);
          dx.fillStyle = 'rgba(22,22,20,.5)';
          for (let x = -20; x < W + 40; x += 11) for (let k = 0; k < 3; k++) dx.fillRect(x + k * 3, k * 11, 7, 8);
          dx.restore();
        }
        for (let i = 0; i < 7; i++) blotch(dx, rnd() * W, rnd() * H, range(22, 60), '14,13,12', .85);
        speckle(dx, density(.05), ['rgba(20,18,15,.4)', 'rgba(165,155,130,.3)'], .7, 2.4);
        joints(dx, 'rgba(18,17,15,.75)', 'rgba(140,132,112,.25)');
      },
    },
    window: {
      hint: 'Drag across the window to wipe it.',
      clean() {
        const g = cx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#5db4e6'); g.addColorStop(.75, '#cdeaf7'); g.addColorStop(1, '#f7f3df');
        cx.fillStyle = g; cx.fillRect(0, 0, W, H);
        // hills and low rooftops
        cx.fillStyle = '#8fb3ad'; cx.beginPath(); cx.moveTo(0, H);
        for (let x = 0; x <= W; x += 12) cx.lineTo(x, H * (.68 + .06 * Math.sin(x / 170) + .035 * Math.sin(x / 61)));
        cx.lineTo(W, H); cx.fill();
        cx.fillStyle = '#3f6f61';
        for (let x = 0; x < W;) { const w = range(50, 130), h = range(.1, .2) * H; cx.fillRect(x, H - h, w, h); x += w; }
        for (let x = range(40, 120); x < W; x += range(130, 300)) palm(x, range(.32, .56) * H);
        frame(cx);
      },
      dirt() {
        dx.fillStyle = 'rgba(158,146,118,.74)'; dx.fillRect(0, 0, W, H);
        for (let i = 0; i < 40; i++) blotch(dx, rnd() * W, rnd() * H, range(40, 170), rnd() < .5 ? '105,94,72' : '205,195,168', .35);
        for (let i = 0; i < W / 9; i++) { // dried drips
          const x = rnd() * W, y = rnd() * H * .7, l = range(30, H * .6);
          const s = dx.createLinearGradient(0, y, 0, y + l);
          s.addColorStop(0, 'rgba(90,80,60,0)'); s.addColorStop(1, 'rgba(90,80,60,.45)');
          dx.fillStyle = s; dx.fillRect(x, y, range(1, 3.5), l);
        }
        speckle(dx, density(.012), ['rgba(70,62,46,.5)', 'rgba(230,222,200,.4)'], .8, 3);
      },
    },
    carpet: {
      hint: 'Drag across the carpet to clean it.',
      clean() { pile(cx, '#7fa3b3', ['#93b7c6', '#6c90a1', '#a7c7d3', '#7699a9']); },
      dirt() {
        pile(dx, 'rgba(96,84,68,.93)', ['rgba(120,106,84,.9)', 'rgba(74,64,52,.9)', 'rgba(107,96,80,.9)']);
        for (let i = 0; i < 26; i++) blotch(dx, rnd() * W, rnd() * H, range(50, 150), '50,40,30', .32);
        for (let i = 0; i < 6; i++) { // coffee rings and spills
          const x = rnd() * W, y = rnd() * H, r = range(20, 46);
          blotch(dx, x, y, r * 1.3, '58,30,14', .7);
          dx.strokeStyle = 'rgba(48,24,10,.55)'; dx.lineWidth = 5;
          dx.beginPath(); dx.arc(x + r, y - r * .4, r, 0, 7); dx.stroke();
        }
      },
    },
  };

  function joints(c, dark, light) {
    const step = Math.max(210, W / 5);
    for (let x = step; x < W - 20; x += step) {
      c.fillStyle = dark; c.fillRect(x, 0, 4, H);
      c.fillStyle = light; c.fillRect(x + 4, 0, 1.5, H);
    }
  }
  function frame(c) {
    const n = W < 600 ? 2 : 4, t = 16;
    for (let i = 0; i <= n; i++) {
      const x = Math.min(W - t, Math.max(0, (W / n) * i - t / 2));
      c.fillStyle = '#fff'; c.fillRect(x, 0, t, H);
      c.fillStyle = 'rgba(20,35,28,.2)'; c.fillRect(x + t, 0, 3, H);
    }
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, t); c.fillRect(0, H - t, W, t);
  }
  function palm(x, top) {
    cx.strokeStyle = '#24493d'; cx.fillStyle = '#24493d'; cx.lineCap = 'round';
    const lean = range(-14, 14);
    cx.lineWidth = 5; cx.beginPath(); cx.moveTo(x, H); cx.quadraticCurveTo(x + lean * .2, H * .7, x + lean, top); cx.stroke();
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (i / 10) * 1.3 - Math.PI * 1.15, l = range(30, 44);
      const ex = x + lean + Math.cos(a) * l, ey = top + Math.sin(a) * l * .7 + 13;
      const mx = x + lean + Math.cos(a) * l * .6, my = top + Math.sin(a) * l * .8 - 7;
      cx.beginPath(); cx.moveTo(x + lean, top); cx.quadraticCurveTo(mx, my - 4, ex, ey); cx.quadraticCurveTo(mx, my + 6, x + lean, top); cx.fill();
    }
  }
  function pile(c, base, colors) {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    c.lineWidth = 1.6; c.lineCap = 'round';
    for (const color of colors) {
      c.strokeStyle = color; c.beginPath();
      for (let i = 0, n = density(.022); i < n; i++) {
        const x = rnd() * W, y = rnd() * H;
        c.moveTo(x, y); c.lineTo(x + range(-2.5, 2.5), y + range(3, 7));
      }
      c.stroke();
    }
  }

  function wipe(x0, y0, x1, y1) {
    dx.save();
    dx.globalCompositeOperation = 'destination-out';
    dx.lineCap = 'round';
    for (const [w, a] of [[1, .22], [.86, .45], [.72, 1]]) { // soft edge, clean middle
      dx.strokeStyle = `rgba(0,0,0,${a})`; dx.lineWidth = R * 2 * w;
      dx.beginPath(); dx.moveTo(x0, y0); dx.lineTo(x1 + .01, y1); dx.stroke();
    }
    dx.restore();
  }

  // Moves the washer along a path of points, or finishes at once for reduced motion.
  function run(points, speed, done) {
    cancelAnimationFrame(raf);
    if (still) {
      for (let i = 1; i < points.length; i++) wipe(...points[i - 1], ...points[i]);
      return done && done();
    }
    let i = 1, [x, y] = points[0], last = 0;
    const tick = t => {
      let left = Math.min(40, last ? t - last : 16) * speed; last = t;
      while (left > 0 && i < points.length) {
        const [tx, ty] = points[i], d = Math.hypot(tx - x, ty - y);
        const k = d ? Math.min(1, left / d) : 1;
        const nx = x + (tx - x) * k, ny = y + (ty - y) * k;
        wipe(x, y, nx, ny); x = nx; y = ny; left -= d;
        if (k === 1) i++;
      }
      if (i < points.length) raf = requestAnimationFrame(tick); else if (done) done();
    };
    raf = requestAnimationFrame(tick);
  }

  let isClean = false;
  function setClean(v) { isClean = v; allBtn.textContent = v ? 'Get it dirty again' : 'Wash it all'; }

  function draw() {
    cancelAnimationFrame(raf);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight; R = Math.max(34, Math.min(W * .07, H * .17));
    for (const [cv, c] of [[clean, cx], [dirt, dx]]) {
      cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    seed = 4242;
    surfaces[surface].clean(); surfaces[surface].dirt();
    hint.textContent = surfaces[surface].hint;
    setClean(false);
    // One pass to show what happens; the visitor does the rest.
    run([[-R, H * .52], [W * .56, H * .52]], W / 1300);
  }

  let from = null;
  const at = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  stage.addEventListener('pointerdown', e => {
    cancelAnimationFrame(raf);
    from = at(e); wipe(...from, ...from);
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!from) return;
    for (const p of (e.getCoalescedEvents?.() || []).concat(e)) { const to = at(p); wipe(...from, ...to); from = to; }
  });
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, () => { from = null; });

  allBtn.addEventListener('click', () => {
    if (isClean) return draw();
    const pts = [];
    for (let y = R * .6, d = 0; y < H + R * .7; y += R * 1.3, d ^= 1) pts.push(d ? [W + R, y] : [-R, y], d ? [-R, y] : [W + R, y]);
    setClean(true);
    run(pts, (W * pts.length / 2) / 1600);
  });
  document.querySelectorAll('[data-surface]').forEach(b => b.addEventListener('click', () => {
    surface = b.dataset.surface;
    document.querySelectorAll('[data-surface]').forEach(o => o.setAttribute('aria-pressed', o === b));
    draw();
  }));

  let timer, lastW = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (stage.clientWidth !== lastW) { lastW = stage.clientWidth; draw(); } }, 150); });
  const start = () => { lastW = stage.clientWidth; draw(); };
  (document.fonts ? document.fonts.load('800 80px "Barlow Condensed"') : Promise.resolve()).then(start, start);
})();
