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

// ---------- The uniform in a dark room, and the intro: logo on black, zoom out to the shirt, shirt moves aside ----------
// A 3D model of someone wearing the uniform, seen from the back. The cloth was draped on the body and lit like a studio photo in Blender, at four angles (images/shirt*.webp).
// Here those pictures are laid back on the model (images/shirt.bin), so it can turn for real and still look like the studio picture.
const page = document.documentElement;
const hero = document.querySelector('.hero');
const spot = hero.querySelector('.shirt'); // where the shirt ends up; styles.css decides
const endIntro = () => page.classList.remove('intro');
const noShirt = () => { endIntro(); document.querySelector('.stage')?.remove(); hero.classList.remove('live'); }; // the picture of the shirt stays

(async () => {
  let intro = page.classList.contains('intro');
  let ready = false;
  const giveUp = setTimeout(() => { if (!ready) { intro = false; endIntro(); } }, 5000); // slow connection: show the page
  const canvas = document.createElement('canvas');
  const gl = !still && canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return noShirt();
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const d = spot.dataset;
  const [bin, ...pictures] = await Promise.all([fetch(d.model).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), load(d.left), load(spot.querySelector('img').src), load(d.front), load(d.right), load(d.logo)]);

  // The studio camera, in metres. The pictures were taken with the shirt turned -14, -6, 1 and 8 degrees.
  const ANGLES = [-14, -6, 1, 8], REST = -6, RATIO = 2640 / 2560, EYE = [0, 2.6, -.26], AIM = [0, 0, -.28], LENS = 123 / 18, MARK = [.0038, .1191, -.2228];
  const unit = v => { const l = Math.hypot(...v); return v.map(n => n / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ahead = unit(AIM.map((n, i) => n - EYE[i])), right = [-1, 0, 0], up = [0, -ahead[2], ahead[1]].map(n => n * -1);
  const turned = (p, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), n = Math.sin(r); return [c * p[0] - n * p[1], n * p[0] + c * p[1], p[2]]; };
  const seenAt = p => { const v = p.map((n, i) => n - EYE[i]), z = dot(v, ahead); return [dot(v, right) / z * LENS / 2, dot(v, up) / z * LENS / 2]; }; // in picture widths from the middle

  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 p; layout(location=1) in float back; layout(location=2) in vec2 u;
    uniform vec3 eye, ahead, right, up, middle; uniform vec2 size, at; uniform float scale, lay, turn, lens;
    out vec3 P; out vec2 U; out vec2 S; out float B;
    vec3 spin(vec3 q, float r) { float c = cos(r), n = sin(r); return vec3(c * q.x - n * q.y, n * q.x + c * q.y, q.z); }
    void main() {
      P = p * .9; U = u * .9; B = back;
      vec3 flatten = middle + right * -U.x + up * (U.y + .245) + ahead * (1. - back) * .2;
      vec3 worn = spin(P, turn);
      if (back < -.5) flatten = worn + ahead * .5;                               // neck and arms wait behind the flat logo
      vec3 v = mix(flatten, worn, lay) - eye;
      float z = dot(v, ahead);
      S = vec2(dot(v, right), dot(v, up)) / z * lens / 2.;
      gl_Position = vec4((S * scale + at) * 2. / size, (z - 2.8) / .9, 1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 P; in vec2 U; in vec2 S; in float B; out vec4 o;
    uniform sampler2D s0, s1, s2, s3, logo; uniform vec4 weight, angle; uniform vec3 eye, ahead, right, up; uniform vec2 lamp, size, at;
    uniform float lens, lit, print, dim, ratio, scale, shade;
    vec3 look(sampler2D s, float r) {
      float c = cos(r), n = sin(r); vec3 v = vec3(c * P.x - n * P.y, n * P.x + c * P.y, P.z) - eye;
      vec2 q = vec2(dot(v, right), dot(v, up)) / dot(v, ahead) * lens / 2.;
      vec4 t = texture(s, vec2(q.x + .5, .5 - q.y / ratio));
      return pow(t.rgb / max(t.a, .02), vec3(2.2));
    }
    void main() {
      vec3 col = vec3(0.);
      if (weight.x > 0.) col += weight.x * look(s0, angle.x);
      if (weight.y > 0.) col += weight.y * look(s1, angle.y);
      if (weight.z > 0.) col += weight.z * look(s2, angle.z);
      if (weight.w > 0.) col += weight.w * look(s3, angle.w);
      vec4 ink = texture(logo, vec2(.5 - U.x / .335, .5 - (U.y + .245) / .27546)) * step(.5, B);
      float seen = smoothstep(0., 1., lit * 2.3 - (S.x + .5) * 1.3);          // the light comes on from the left
      vec2 a = (S - vec2(-.05, .16) - lamp * .16) * vec2(1.5, 1.35); float pool = .55 + .6 * exp(-dot(a, a));
      vec2 page = (S * scale + at) / size + .5;
      float under = mix(1., smoothstep(.12, .62, page.x), shade);               // darker where the words are
      col *= mix(1., pool * mix(.74, .86, ink.a) * mix(.34, 1., under), dim);
      col += vec3(.0013, .0021, .0062) * (1. - ink.a) * step(-.5, B);                          // the deepest shadows stay navy
      col = pow(col, vec3(1. / 2.2));
      vec3 drawn = ink.rgb * print;
      float end = B < -.5 ? (1. - smoothstep(-.015, .07, P.z)) * smoothstep(-.56, -.47, P.z) : 1.;              // the neck and the hands fade into the dark
      o = vec4(mix(drawn, col, seen), max(seen, ink.a * print)) * end;
      if (o.a < .004) discard;
    }`;
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('shader');
  gl.useProgram(program);
  const at = name => gl.getUniformLocation(program, name), dyn = Object.fromEntries(['size', 'at', 'lamp', 'scale', 'lay', 'lit', 'print', 'dim', 'turn', 'weight', 'shade'].map(k => [k, at(k)]));
  ['s0', 's1', 's2', 's3', 'logo'].forEach((n, i) => gl.uniform1i(at(n), i));
  Object.entries({ eye: EYE, ahead, right, up, middle: turned(MARK, 0) }).forEach(([k, v]) => gl.uniform3fv(at(k), v));
  gl.uniform1f(at('lens'), LENS);
  gl.uniform1f(at('ratio'), RATIO);
  gl.uniform4fv(at('angle'), ANGLES.map(n => n * Math.PI / 180));

  // ----- The model -----
  const [points, corners] = new Uint32Array(bin, 0, 2);
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 8, points * 12), gl.STATIC_DRAW);
  [[3, 0], [1, 6], [2, 8]].forEach(([n, from], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.SHORT, true, 12, from); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bin, 8 + points * 12, corners), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);

  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  pictures.forEach((img, i) => {
    if (innerWidth < 700 && img.naturalWidth > 1400 && i < 4) { // phones do not need the full size
      const c = document.createElement('canvas'), k = 1440 / img.naturalWidth;
      c.width = 1440;
      c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, c.width, c.height);
      img = c;
    }
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  });
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  spot.after(stage);

  // ----- The shirt and its light follow the pointer a little -----
  let lampX = 0, lampY = 0, aimX = 0, aimY = 0, touched = -9999, seen = true, running = false;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect();
    aimX = ((e.clientX - b.left) / b.width - .7) * 1.6;
    aimY = (.45 - (e.clientY - b.top) / b.height) * 1.2;
    touched = performance.now();
  });

  // ----- Intro -----
  let began = 0;
  const skip = () => { if (intro) { intro = false; hero.style.removeProperty('--glow-x'); endIntro(); } };
  if (intro) {
    hero.querySelector('.skip-intro').addEventListener('click', skip);
    ['wheel', 'touchmove', 'keydown'].forEach(ev => addEventListener(ev, skip, { passive: true, once: true }));
  }
  const ease = (t, a, b) => { const k = Math.min(Math.max((t - a) / (b - a), 0), 1); return k * k * k * (k * (k * 6 - 15) + 10); };
  const mix = (a, b, k) => a + (b - a) * k;
  const frame = now => {
    if (!seen || document.hidden) { running = false; return; }
    const dpr = Math.min(devicePixelRatio, 2), W = canvas.clientWidth, H = canvas.clientHeight;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const s = stage.getBoundingClientRect(), b = spot.getBoundingClientRect(), full = b.width;
    let turn = REST;
    const mark = seenAt(turned(MARK, REST));
    const home = [b.left + b.width / 2 - s.left - W / 2 + mark[0] * full, H / 2 - (b.top + b.height / 2 - s.top) + mark[1] * full]; // where the print ends up
    let scale = full, x = home[0], y = home[1], lay = 1, lit = 1, print = 0, dim = 1;
    if (intro) {
      began ||= now;
      const t = (now - began) / 1000;
      const out = ease(t, 1.5, 3.7), move = ease(t, 3.2, 4.8);
      const close = Math.min(W * .62, H * .78) / (.335 * LENS / 2 / 2.48);
      scale = Math.exp(mix(Math.log(close * mix(.86, 1.06, ease(t, 0, 1.9))), Math.log(full), out));
      x = home[0] * move;
      y = home[1] * move;
      print = ease(t, .1, .9);
      lay = ease(t, 1.1, 2.3); // the flat logo becomes cloth on a body
      lit = ease(t, 1.45, 3.1);
      turn = mix(mix(1, 6, ease(t, 1.3, 3)), REST, ease(t, 2.7, 4.9));
      dim = ease(t, 3.3, 4.9);
      hero.style.setProperty('--glow', lit);
      hero.style.setProperty('--glow-x', 50 + 20 * move + '%');
      if (t > 4.1) endIntro();
      if (t > 4.9) { intro = false; touched = -9999; hero.style.removeProperty('--glow-x'); }
    } else {
      const idle = now - touched > 2500;
      lampX += ((idle ? Math.sin(now / 3700) * .3 : aimX) - lampX) * .04;
      lampY += ((idle ? 0 : aimY) - lampY) * .04;
      turn = Math.min(Math.max(REST + lampX * 6, -14), 8);
    }
    const now_ = seenAt(turned(MARK, turn)), pinned = lay; // the print stays put while the shirt turns around it
    const flatMark = seenAt(MARK);
    x -= mix(flatMark[0], now_[0], pinned) * scale;
    y -= mix(flatMark[1], now_[1], pinned) * scale;
    const weight = ANGLES.map((a, i) => {
      const before = ANGLES[i - 1] ?? -99, after = ANGLES[i + 1] ?? 99;
      return Math.max(0, turn <= a ? (turn - before) / (a - before) : (after - turn) / (after - a));
    });
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(dyn.size, W, H);
    gl.uniform2f(dyn.at, x, y);
    gl.uniform2f(dyn.lamp, lampX, lampY);
    gl.uniform4fv(dyn.weight, weight);
    Object.entries({ scale, lay, lit, print, dim, turn: turn * Math.PI / 180, shade: W > 820 ? 1 : 0 }).forEach(([k, v]) => gl.uniform1f(dyn[k], v));
    gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    hero.classList.add('live');
    requestAnimationFrame(frame);
  };
  const go = () => { if (!running && seen && !document.hidden) { running = true; requestAnimationFrame(frame); } };
  canvas.addEventListener('webglcontextlost', () => { seen = false; noShirt(); });
  ready = true;
  clearTimeout(giveUp);
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; go(); }).observe(hero);
  document.addEventListener('visibilitychange', go);
  go();
})().catch(noShirt);
