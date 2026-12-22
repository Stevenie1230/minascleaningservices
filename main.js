// ---------- Menu on iPad and phone ----------
const menu = document.getElementById('menu');
const menuBtn = document.querySelector('.menu-btn');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

// ---------- Before and after sliders ----------
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.ba').forEach(box => {
  const range = box.querySelector('input');
  let touched = false;
  const show = p => {
    box.style.setProperty('--pos', p + '%');
    box.classList.toggle('lo', p < 18);
    box.classList.toggle('hi', p > 82);
  };
  const user = () => { touched = true; show(+range.value); };
  range.addEventListener('pointerdown', () => { touched = true; });
  range.addEventListener('input', user);
  if (still) return;
  // Sweeps once when it first comes into view, to show that it moves.
  const stops = [50, 80, 24, 50];
  new IntersectionObserver((seen, io) => {
    if (!seen[0].isIntersecting) return;
    io.disconnect();
    const start = performance.now() + 500;
    const step = now => {
      if (touched) return;
      const k = Math.min(Math.max((now - start) / 2600, 0), 1) * 3;
      const s = Math.min(Math.floor(k), 2), f = k - s;
      const p = stops[s] + (stops[s + 1] - stops[s]) * f * f * (3 - 2 * f);
      range.value = p;
      show(p);
      if (k < 3) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: .45 }).observe(box);
});

// ---------- Sections rise in on scroll ----------
const rise = new IntersectionObserver(seen => seen.forEach(s => {
  if (!s.isIntersecting) return;
  s.target.classList.add('in');
  rise.unobserve(s.target);
}), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rise').forEach(el => {
  const i = el.matches('li') ? [...el.parentNode.children].indexOf(el) : 0;
  el.style.setProperty('--d', i * .12 + 's');
  rise.observe(el);
});

// ---------- Job videos: silent, play while on screen, tap to pause ----------
document.querySelectorAll('.clip').forEach(box => {
  const video = box.querySelector('video'), button = box.querySelector('button');
  const what = button.getAttribute('aria-label').replace('Play ', '');
  let stopped = still;
  const label = () => { box.classList.toggle('playing', !video.paused); button.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} ${what}`); };
  video.addEventListener('play', label);
  video.addEventListener('pause', label);
  button.addEventListener('click', () => { stopped = !video.paused; stopped ? video.pause() : video.play().catch(() => {}); });
  new IntersectionObserver(seen => {
    if (!seen.at(-1).isIntersecting) video.pause();
    else if (!stopped) video.play().catch(() => {});
  }, { threshold: .4 }).observe(box);
});

// ---------- The services photo follows the service you point at ----------
const photos = document.querySelectorAll('.services-photo img');
document.querySelectorAll('[data-photo]').forEach(a => ['mouseenter', 'focus'].forEach(ev => a.addEventListener(ev, () => {
  photos.forEach((p, i) => p.classList.toggle('on', i === +a.dataset.photo));
})));

// ---------- Service area map: check a city or ZIP against the radius ----------
const near = document.getElementById('near-me');
const nearOut = document.getElementById('near-out');
const found = document.getElementById('found');
const REACH = +near.dataset.miles;
let places; // places.js holds every California ZIP; it loads the first time someone checks
function loadPlaces() {
  return places ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'places.js';
    s.onload = () => {
      const zips = {}, towns = {};
      PLACES.split('|').forEach(row => {
        const [name, ...rest] = row.split(';');
        const spots = rest.map(r => { const [z, la, lo] = r.split(','); return zips[z] = { name: `${name} ${z}`, la: la / 100, lo: -lo / 100 }; });
        const mean = k => spots.reduce((t, s) => t + s[k], 0) / spots.length;
        towns[name.toLowerCase()] = { name, la: mean('la'), lo: mean('lo') };
      });
      ok({ zips, towns });
    };
    s.onerror = () => { places = null; fail(); };
    document.head.append(s);
  });
}
function milesFromLA(la, lo) {
  const r = Math.PI / 180, a = Math.sin((la - 34.0522) * r / 2) ** 2 + Math.cos(la * r) * Math.cos(34.0522 * r) * Math.sin((lo + 118.2437) * r / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(a));
}
async function checkPlace(text) {
  const typed = text.trim().toLowerCase().replace(/,?\s+(ca|california)$/, '').replace(/\s+/g, ' ').replace(/^(\d{5})-\d{4}$/, '$1');
  const call = 'Call us at (877) 940-6462';
  if (!typed) return;
  let spot;
  try {
    const { zips, towns } = await loadPlaces();
    spot = Object.hasOwn(zips, typed) ? zips[typed] : Object.hasOwn(towns, typed) ? towns[typed] : null;
  } catch { nearOut.textContent = `The checker didn't load. ${call} and we'll tell you.`; return; }
  const dot = spot && [...document.querySelectorAll('.pt[data-city]')].find(p => p.dataset.city === spot.name);
  document.querySelectorAll('.pt[data-city]').forEach(p => p.classList.toggle('on', p === dot));
  document.querySelectorAll('[data-go]').forEach(b => b.setAttribute('aria-pressed', !!spot && b.dataset.go === spot.name));
  found.hidden = true;
  if (!spot) { nearOut.textContent = `We couldn't find that place in California. Check the spelling, or try a ZIP code.`; return; }
  const miles = Math.round(milesFromLA(spot.la, spot.lo));
  nearOut.textContent = miles > REACH ? `${spot.name} is about ${miles} miles from downtown LA, outside our usual area. ${call} to ask.`
    : miles < 5 ? `Yes, we cover ${spot.name}.` : `Yes, we cover ${spot.name}. It's about ${miles} miles from downtown LA.`;
  const [x0, x1, y0, y1] = document.querySelector('.map').dataset.box.split(',').map(Number);
  const x = (spot.lo - x0) / (x1 - x0), y = (y1 - spot.la) / (y1 - y0);
  if (!dot && x > .02 && x < .98 && y > .02 && y < .98) {
    found.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
    found.className = `pt found ${miles < 25 ? 't' : x > .55 ? 'l' : 'r'}`; // close to downtown the label goes above, clear of "Los Angeles"
    found.firstChild.textContent = spot.name;
    found.hidden = false;
  }
}
near.hidden = false;
near.addEventListener('submit', e => { e.preventDefault(); checkPlace(near.querySelector('input').value); });
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { near.querySelector('input').value = b.dataset.go; checkPlace(b.dataset.go); }));

// The quote form adapts to who is asking: data-client / data-key = production | residential | commercial.
const form = document.getElementById('quote-form');

function setForm(key) {
  form.querySelector(`[data-key="${key}"]`).checked = true;
  document.getElementById('show-field').hidden = key !== 'production';
  form.elements.Production.required = key === 'production';
  form.querySelectorAll('.chips label').forEach(l => {
    const box = l.querySelector('input');
    l.hidden = !l.dataset.for.split(' ').includes(key) && !box.checked;
  });
}

form.addEventListener('change', e => { if (e.target.name === 'Client') setForm(e.target.dataset.key); });

// "Get a quote" next to a service ticks that service. If the chosen client type
// doesn't include it, switch to one that does.
document.querySelectorAll('[data-service]').forEach(a => a.addEventListener('click', () => {
  const box = [...form.querySelectorAll('[name=Services]')].find(i => i.value === a.dataset.service);
  const fits = box.closest('label').dataset.for.split(' ');
  const now = form.querySelector('[name=Client]:checked').dataset.key;
  box.checked = true;
  setForm(fits.includes(now) ? now : fits[0]);
}));
setForm('production');

// ---------- Quote form: writes an email for the visitor to send ----------
const EMAIL = 'minascleaningservices19@gmail.com';
const after = document.getElementById('after');
const text = document.getElementById('after-text');
const copy = document.getElementById('copy');

// Every field has to be filled in. Messages show under the field, and clear once it is fixed.
form.noValidate = true;
const picks = document.getElementById('services-pick');
const ASK = {
  Location: 'Enter the city or address.', Date: 'Enter a date, or how often you need us.', Production: 'Enter the production name.',
  Details: 'Tell us a little about the job.', Name: 'Enter your name.', Phone: 'Enter a phone number with area code.',
};
function mark(el, message) {
  const inputs = el === picks ? [...picks.querySelectorAll('input')] : [el];
  const id = `err-${el.name || el.id}`;
  let note = document.getElementById(id);
  if (message && !note) {
    note = document.createElement('span');
    note.id = id;
    note.className = 'err';
    el.after(note);
  }
  if (note) message ? note.textContent = message : note.remove();
  picks === el && picks.classList.toggle('bad', !!message);
  inputs.forEach(i => {
    message ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid');
    message ? i.setAttribute('aria-describedby', id) : i.removeAttribute('aria-describedby');
  });
  return message ? inputs.find(i => !i.closest('label').hidden) : null;
}
function check(el) {
  if (el === picks) return mark(picks, picks.querySelector(':checked') ? '' : 'Pick at least one service.');
  const value = el.value.trim();
  const ok = !el.required || (el.name === 'Phone' ? value.replace(/\D/g, '').length >= 10 : value);
  return mark(el, ok ? '' : ASK[el.name]);
}
const recheck = e => {
  const el = e.target.name === 'Services' ? picks : e.target;
  if (e.target.name === 'Client') { if (form.elements.Production.hasAttribute('aria-invalid')) check(form.elements.Production); }
  else if (el === picks ? picks.classList.contains('bad') : el.hasAttribute('aria-invalid')) check(el);
};
form.addEventListener('input', recheck);

form.addEventListener('submit', e => {
  e.preventDefault();
  const wrong = [picks, ...Object.keys(ASK).map(k => form.elements[k])].map(check).filter(Boolean);
  if (wrong.length) {
    after.hidden = true;
    wrong[0].focus({ preventScroll: true });
    wrong[0].closest('label').scrollIntoView({ block: 'center' });
    return;
  }
  const f = new FormData(form);
  const get = k => (f.get(k) || '').trim();
  const services = f.getAll('Services').join(', ') ;
  const production = get('Client') === 'Production' && get('Production');
  const body = [
    `Name: ${get('Name')}`,
    `Phone: ${get('Phone')}`,
    `Client: ${get('Client')}`,
    production && `Production: ${production}`,
    `Services: ${services}`,
    `Location: ${get('Location')}`,
    get('Date') && `Date: ${get('Date')}`,
    get('Details') && `\n${get('Details')}`,
  ].filter(Boolean).join('\n');
  text.textContent = body;
  after.hidden = false;
  after.focus();
  const subject = `Quote request: ${get('Client')}, ${get('Location')}`;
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

// ---------- A soft light follows the pointer ----------
document.querySelectorAll('.work ul, .services ul, .quote').forEach(area => area.addEventListener('pointermove', e => {
  area.querySelectorAll('li, li a, form').forEach(el => {
    const b = el.getBoundingClientRect();
    el.style.setProperty('--x', e.clientX - b.left + 'px');
    el.style.setProperty('--y', e.clientY - b.top + 'px');
  });
}));

// ---------- The uniform in 3D, and the intro: logo on black, zoom out to the shirt, shirt moves aside ----------
const page = document.documentElement;
const hero = document.querySelector('.hero');
const spot = hero.querySelector('.shirt'); // where the shirt ends up; styles.css decides
const endIntro = () => page.classList.remove('intro');

(async () => {
  let intro = page.classList.contains('intro');
  const giveUp = setTimeout(() => { if (!ready) { intro = false; endIntro(); } }, 5000); // slow connection: show the page
  let ready = false;
  const canvas = document.createElement('canvas');
  const gl = !still && canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return endIntro(); // the picture of the shirt stays
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  let model, pictures;
  try {
    [model, ...pictures] = await Promise.all([fetch(spot.dataset.model).then(r => r.ok ? r.arrayBuffer() : Promise.reject()), ...['back', 'chest', 'seams', 'folds'].map(k => load(spot.dataset[k]))]);
  } catch { return endIntro(); }

  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, `#version 300 es
    in vec3 p; in vec3 n; in vec2 u; in float ao, side;
    uniform vec2 turn, size, at, focus; uniform float scale, drape;
    out vec3 N, V; out vec2 U; out float A, S;
    vec3 spin(vec3 v) { float c = cos(turn.x), s = sin(turn.x); v = vec3(v.x*c + v.z*s, v.y, v.z*c - v.x*s); c = cos(turn.y); s = sin(turn.y); return vec3(v.x, v.y*c - v.z*s, v.z*c + v.y*s); }
    void main() {
      vec3 sheet = vec3(u.x * .8, u.y * .8 + .381, side < .5 ? .1 : -.1); // laid flat, facing us: how the logo starts
      vec3 q = spin(mix(sheet, p * .5, drape)); float w = 1. - q.z / 2.6;
      N = spin(mix(vec3(0., 0., side < .5 ? 1. : -1.), n, drape)); V = vec3(0., 0., 2.6) - q; U = u * .8; A = ao; S = side;
      gl_Position = vec4(((q.xy - focus * w) * scale + at * w) * 2. / size, -q.z * .5 * w, w);
    }`],
  [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float;
    in vec3 N, V; in vec2 U; in float A, S; uniform sampler2D back, chest, seams, folds; uniform float cloth, print; out vec4 o;
    void main() {
      vec3 n = normalize(N), v = normalize(V); bool inside = !gl_FrontFacing; if (inside) n = -n;
      vec2 b = vec2((U.x + .162) / .324, (-.1 - U.y) / 0.2731), c = vec2((-U.x - 0.0157) / 0.1226, (-0.1248 - U.y) / 0.0113);
      vec4 ink = S < .5 ? texture(back, b) : texture(chest, c); vec2 k = S < .5 ? b : c;
      if (inside || any(lessThan(k, vec2(0.))) || any(greaterThan(k, vec2(1.)))) ink = vec4(0.);
      vec2 m = vec2(clamp(abs(U.x) / .45, .001, .999) * .5 + (S < .5 ? 0. : .5), (.02 - U.y) / .78);
      vec3 seam = inside ? vec3(0.) : texture(seams, m).rgb;
      // knit: fine rows that fade out when they get smaller than a pixel
      vec2 g = U * vec2(5200., 3900.); float near = 1. - smoothstep(.5, 2.2, max(fwidth(g.x), fwidth(g.y)));
      float knit = sin(g.x + .9 * sin(g.y)) * sin(g.y) * near; float rib = sin(U.x * 1500.) * (1. - smoothstep(.5, 2.4, fwidth(U.x * 1500.)));
      vec3 base = vec3(.0135, .0185, .048) * (1. + .22 * knit + .16 * rib * seam.g) * (1. - .55 * seam.r);
      base = mix(base, pow(ink.rgb, vec3(2.2)) * (.5 + .03 * knit), ink.a);
      vec3 key = normalize(vec3(-.55, .62, .62)), fill = normalize(vec3(.85, .05, .5)), rim = normalize(vec3(.75, .45, -.55));
      float d = max(0., (dot(n, key) + .18) / 1.18), f = max(0., dot(n, fill)), r = max(0., (dot(n, rim) + .25) / 1.25), e = 1. - max(0., dot(n, v));
      float occ = A * A;
      vec3 light = vec3(1.02, 1., .97) * 2.5 * d * mix(occ, 1., .25) + vec3(.55, .7, 1.) * .55 * f * occ + mix(vec3(.10, .12, .2), vec3(.34, .4, .56), n.y * .5 + .5) * occ;
      // the real shirt's creases, taken from the photos
      float fold = inside ? 1. : clamp(1. + (texture(folds, vec2((U.x / .9 + .5) * .5 + (S < .5 ? 0. : .5), (.02 - U.y) / .78)).r - .502) * 2.6, .3, 2.);
      light *= mix(fold, 1., .45 * ink.a);
      vec3 col = base * light;
      col += (vec3(.16, .24, .5) * pow(e, 2.5) * (.25 + r) * .55 + vec3(.05, .065, .12) * pow(max(0., dot(n, normalize(key + v))), 14.) * .5) * occ * (1. - .7 * ink.a);
      if (inside) col *= .32;
      col = pow(col / (1. + col * .22), vec3(1. / 2.2));
      vec3 flat_ = ink.rgb * ink.a;
      col = mix(flat_, col, cloth);
      o = vec4(col, 1.) * mix(ink.a * print, 1., clamp(cloth * 4., 0., 1.));
    }`]].forEach(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return endIntro();
  gl.useProgram(program);

  const [points, corners] = new Uint32Array(model, 0, 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(model, 8, points * 16), gl.STATIC_DRAW);
  [['p', 3, gl.SHORT, 0], ['u', 2, gl.SHORT, 6], ['n', 3, gl.BYTE, 10], ['ao', 1, gl.UNSIGNED_BYTE, 13], ['side', 1, gl.UNSIGNED_BYTE, 14]].forEach(([name, count, type, from]) => {
    const i = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, count, type, true, 16, from);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(model, 8 + points * 16, corners), gl.STATIC_DRAW);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  pictures.forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.uniform1i(gl.getUniformLocation(program, ['back', 'chest', 'seams', 'folds'][i]), i);
  });
  gl.enable(gl.DEPTH_TEST);
  const at = Object.fromEntries(['turn', 'size', 'at', 'focus', 'scale', 'cloth', 'print', 'drape'].map(k => [k, gl.getUniformLocation(program, k)]));
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  spot.after(stage);

  // ----- Turning: follows the pointer a little, spins all the way round when dragged -----
  let turn = 0, tip = 0, aim = 0, aimTip = 0, grab = null, touched = 0, seen = true, running = false;
  hero.addEventListener('pointermove', e => {
    if (grab) { aim = grab.from + (e.clientX - grab.x) / spot.offsetWidth * 3; touched = performance.now(); return; }
    if (e.pointerType !== 'mouse' || performance.now() - touched < 2500 && Math.abs(aim) > .7) return;
    const b = hero.getBoundingClientRect();
    aim = ((e.clientX - b.left) / b.width - .6) * .8;
    aimTip = ((e.clientY - b.top) / b.height - .5) * .16;
    touched = performance.now();
  });
  hero.addEventListener('pointerdown', e => { if (!intro && !e.target.closest('a,button')) grab = { x: e.clientX, from: turn }; });
  ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, () => { grab = null; }));

  // ----- Intro -----
  let began = 0;
  const skip = () => { if (intro) { intro = false; endIntro(); } };
  if (intro) {
    hero.querySelector('.skip-intro').addEventListener('click', skip);
    ['wheel', 'touchmove', 'keydown'].forEach(ev => addEventListener(ev, skip, { passive: true, once: true }));
  }
  const ease = (t, a, b) => { const k = Math.min(Math.max((t - a) / (b - a), 0), 1); return k * k * k * (k * (k * 6 - 15) + 10); };
  const mix = (a, b, k) => a + (b - a) * k;
  const LOGO = [0, .147]; // middle of the back logo on the shirt, in metres

  const frame = now => {
    if (!seen || document.hidden) { running = false; return; }
    const dpr = Math.min(devicePixelRatio, 2), W = canvas.clientWidth, H = canvas.clientHeight;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const s = stage.getBoundingClientRect(), b = spot.getBoundingClientRect();
    const home = [b.left + b.width / 2 - s.left - W / 2, H / 2 - (b.top + b.height / 2 - s.top)], full = b.height / .80;
    let scale = full, x = home[0], y = home[1], focus = [0, 0], cloth = 1, print = 1, drape = 1, extra = 0;
    if (intro) {
      began ||= now;
      const t = (now - began) / 1000;
      const out = ease(t, 1.35, 3.1), move = ease(t, 2.9, 4.2);
      const close = Math.min(W * .62, H * .78) / .30;
      scale = Math.exp(mix(Math.log(close * mix(.93, 1, ease(t, 0, 1.3))), Math.log(full), out));
      focus = [0, mix(LOGO[1], 0, out)];
      x = home[0] * move;
      y = mix(0, home[1], move);
      cloth = ease(t, 1.45, 2.7);
      print = ease(t, .1, .9);
      drape = ease(t, 1.1, 2.5);
      extra = Math.sin(ease(t, 1.5, 4.3) * Math.PI * 2) * -.32;
      if (t > 3.35) endIntro();
      if (t > 4.3) { intro = false; touched = 0; }
    }
    const idle = !grab && now - touched > 2500;
    if (idle && Math.abs(aim) > .7) aim = 0;
    if (idle && !intro) { turn %= Math.PI * 2; if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; }
    const tx = intro ? extra : idle ? Math.sin(now / 2400) * .3 : aim, ty = idle || intro ? 0 : aimTip;
    turn = intro ? tx : turn + (tx - turn) * (idle ? .022 : .1);
    tip += (ty - tip) * .06;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(at.turn, turn, tip);
    gl.uniform2f(at.size, W, H);
    gl.uniform2f(at.at, x, y);
    gl.uniform2f(at.focus, ...focus);
    gl.uniform1f(at.scale, scale);
    gl.uniform1f(at.cloth, cloth);
    gl.uniform1f(at.print, print);
    gl.uniform1f(at.drape, drape);
    gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    hero.classList.add('live');
    requestAnimationFrame(frame);
  };
  const go = () => { if (!running && seen && !document.hidden) { running = true; requestAnimationFrame(frame); } };
  canvas.addEventListener('webglcontextlost', () => { seen = false; stage.remove(); hero.classList.remove('live'); endIntro(); });
  ready = true;
  clearTimeout(giveUp);
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; go(); }).observe(hero);
  document.addEventListener('visibilitychange', go);
  go();
})();
