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
// images/shirt.webp is the cloth of the real shirt, taken from a video and laid on a slimmer cut, stored as grey tiles: folds (large), outline, two of slopes for the light, depth.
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
  const pictures = await Promise.all([load(spot.dataset.shirt), load(spot.dataset.logo)]);

  const common = `#version 300 es
    precision highp float;
    uniform sampler2D shirt, logo; uniform vec2 size, at, focus, turn, lamp; uniform float scale, lit, print, room, time;`;
  const tiles = `
    float tile(vec2 u, vec2 from) { return texture(shirt, (from + clamp(u, .004, .996) * 640.) / vec2(2880., 1920.)).r; }
    float folds(vec2 u) { return texture(shirt, clamp(u, .002, .998) * 1600. / vec2(2880., 1920.)).r - .55; }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`;
  const place = `
    vec2 put(vec2 u) { return (u - focus) * vec2(scale, -scale) + at; } // shirt position (0 to 1, from the top left) to pixels from the middle
    vec4 clip(vec2 u) {
      float z = texture(shirt, (vec2(1600., 1280.) + clamp(u, .004, .996) * 640.) / vec2(2880., 1920.)).r * .26 - .1;
      vec2 c = u - vec2(.5); float w = 1. - (z * cos(turn.x) - c.x * sin(turn.x)) * .35;
      c.x = c.x * cos(turn.x) + z * sin(turn.x); c.y += z * sin(turn.y);
      return vec4(put(c / mix(1., w, .6) + vec2(.5)) * 2. / size, 0., 1.);
    }`;
  const light = `
    // cloth or print under the lamp: soft key light from the upper left, cool light along the right edge
    vec3 shade(vec2 u, vec3 base, float sheen) {
      vec3 n = vec3(tile(u, vec2(2240., 0.)) * 2. - 1., tile(u, vec2(1600., 640.)) * 2. - 1., 0.); n.z = sqrt(max(.02, 1. - dot(n.xy, n.xy)));
      n = normalize(vec3(n.x + n.z * sin(turn.x) * .6, n.y - n.z * sin(turn.y), n.z));
      float d = folds(u), f = exp(d * 4.3), fall = 1. - .42 * pow(clamp(u.y, 0., 1.), 1.5);
      float key = pow(max(0., (dot(n, normalize(vec3(-.5 + lamp.x, .72 + lamp.y, .62))) + .1) / 1.1), 1.5);
      float right = pow(max(0., dot(n, normalize(vec3(.95, .22, -.02)))), 3.2), left = pow(max(0., dot(n, normalize(vec3(-.92, .42, -.12)))), 2.6);
      vec3 l = vec3(1.04, 1., .95) * key * 3.6 * fall + vec3(.5, .64, 1.) * (right * 2.2 * (1. - .4 * u.y) + left * 1.1) + vec3(.10, .12, .18) * (.65 + .35 * n.y);
      float gleam = pow(max(0., dot(n, normalize(vec3(-.3 + lamp.x, .5 + lamp.y, .8)))), 14.) * exp(d * 8.) * fall;
      return base * l * f + vec3(.45, .6, 1.) * gleam * sheen;
    }
    vec3 film(vec3 c) { return pow(c / (1. + c * .25), vec3(1. / 2.2)); }`;
  const make = (vertex, fragment) => {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, common + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    });
    gl.bindAttribLocation(program, 0, 'u');
    gl.bindAttribLocation(program, 1, 'to');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('shader');
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'logo'), 1);
    const at = Object.fromEntries(['size', 'at', 'focus', 'turn', 'lamp', 'scale', 'lit', 'print', 'room', 'time'].map(k => [k, gl.getUniformLocation(program, k)]));
    return { program, at };
  };
  // the room: a navy wall in the dark with one lamp on it, the shirt's shadow, and a little dust in the light
  const wall = make(`
    in vec2 u; void main() { gl_Position = vec4(u * 2. - 1., 0., 1.); }`, `${tiles}
    out vec4 o; uniform vec2 fw; const vec3 edge = vec3(9., 14., 38.) / 255.; // fw: canvas in real pixels, edge: the page colour
    void main() {
      vec2 p = (gl_FragCoord.xy / fw - .5) * size, c = (p - at) / scale;
      vec2 s = vec2(c.x, -c.y) + focus; 
      float pool = exp(-dot((c - vec2(-.12, .1)) * vec2(1.05, 1.15), (c - vec2(-.12, .1)) * vec2(1.05, 1.15)) * 2.1);
      vec2 q = c - vec2(-1.15, 1.25); float a = atan(q.y, q.x) + .78, beam = exp(-a * a * 9.) * smoothstep(2.9, .3, length(q));
      float plaster = noise(c * 5.) * .5 + noise(c * 13.) * .3 + noise(c * 41.) * .2;
      vec3 col = vec3(.0028, .0042, .0150) + vec3(.0060, .0098, .040) * pool * (.7 + .6 * plaster) + vec3(.010, .016, .052) * beam * (.8 + .4 * plaster);
      float shadow = smoothstep(.0, .9, textureLod(shirt, (vec2(1600., 1280.) + clamp(s - vec2(.07, .05), .01, .99) * 640.) / vec2(2880., 1920.), 4.).r) * step(abs(s.x - .57), .5) * step(abs(s.y - .55), .5);
      col *= 1. - .62 * shadow;
      // the floor below: a soft pool of light, and the shadow of the shirt floating over it
      vec2 e = (s - vec2(.52, 1.05)) * vec2(1.5, 5.);
      col += vec3(.0090, .0150, .052) * exp(-dot(e, e) * 2.6) * smoothstep(.86, 1.06, s.y);
      vec2 k_ = (s - vec2(.515, 1.045)) * vec2(3.1, 30.); col *= 1. - .86 * exp(-dot(k_, k_));
      for (int k = 0; k < 2; k++) { // dust
        vec2 g = c * (5. + float(k) * 4.) + vec2(time * .02, -time * .013 * float(k + 1)), i = floor(g); float h = hash(i + float(k) * 7.);
        vec2 at_ = vec2(hash(i + 3.), hash(i + 9.)) * .7 + .15; float r = length(fract(g) - at_);
        col += vec3(.35, .5, 1.) * step(.72, h) * smoothstep(.035, .0, r) * (.5 + .5 * sin(time * .7 + h * 40.)) * (pool * .10 + beam * .16);
      }
      col *= room;
      col = pow(col, vec3(1. / 2.2));
      col = mix(edge * room, col, smoothstep(0., .10, gl_FragCoord.y / fw.y)); // melts into the page below
      o = vec4(col + (hash(gl_FragCoord.xy + time) - .5) / 160. * room, 1.);
    }`);
  const cloth = make(`${place}
    in vec2 u; out vec2 U; void main() { U = u; gl_Position = clip(u); }`, `${tiles}${light}
    in vec2 U; out vec4 o;
    void main() {
      float d = tile(U, vec2(1600., 0.)) - .5, soft = max(fwidth(d), .012), mask = smoothstep(-.1 * soft, 1.6 * soft, d - .035);
      vec2 g = U * vec2(900., 700.); float near = 1. - smoothstep(.6, 2.4, max(fwidth(g.x), fwidth(g.y)));
      float knit = sin(g.x + .8 * sin(g.y)) * sin(g.y) * near + (noise(U * 620.) - .5) * .8 + (noise(U * vec2(1500., 1300.)) - .5) * .9 * near;
      vec3 col = shade(U, vec3(.0125, .0185, .052) * (1. + .15 * knit), .045);
      o = vec4(film(col) * lit, 1.) * mask * smoothstep(0., .25, lit);
    }`);
  const mark = make(`${place}
    in vec2 u, to; out vec2 U, L;
    void main() {
      U = to; L = u; vec4 flat_ = vec4(put(vec2(.3075, .132) + u * vec2(.385, .3166)) * 2. / size, 0., 1.);
      gl_Position = mix(flat_, clip(to), smoothstep(0., 1., lit));
    }`, `${tiles}${light}
    in vec2 U, L; out vec4 o;
    void main() {
      vec4 ink = texture(logo, L); vec3 c = ink.rgb / max(ink.a, .001);
      vec3 col = film(shade(U, pow(c, vec3(2.2)) * (.62 + .05 * (noise(U * 620.) - .5)), .012));
      o = vec4(mix(c, col, smoothstep(0., .8, lit)), 1.) * ink.a * print;
    }`);

  // ----- Shapes: one square for the room, a fine grid for the shirt, and the logo laid along the folds -----
  const shape = (u, to, cols, rows) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    [u, to].forEach((data, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 0, 0);
    });
    const index = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = y * (cols + 1) + x, b = a + cols + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    return () => { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0); };
  };
  const grid = (cols, rows) => { const g = []; for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) g.push(x / cols, y / rows); return g; };
  const print = Array.from(new Uint16Array(Uint8Array.from(atob('F1AsIThUaCHfV5Qhqlu9IYJf4iF8YwQikWcjIrNrQiLRb2Ei5XN+Iu93liL3e6ciCYCxIiuEtyJaiLgih4yvIqGQlSKilGcilZgrIoSc8SF4oMkheaS4IZiotiGarLAh5LCEIf5PXyUgVJolylfEJZpb6iV4XwwmdWMrJoxnSSata2cmy2+FJt5zoibnd7km8HvJJgKA0iYihNcmTYjXJneMzSaPkLMmk5SGJoqYTCZ/nBQmeaDtJYGk3yWmqOAlrKzdJfewsiW+T0Qp5FN9KZdXoCl0W8ApXl/dKWNj+Sl9ZxMqnmsuKrpvSirLc2Qq1Xd6Kt97iCrwf48qDISRKi+IjSpRjIIqZ5BpKnCUPypxmAkqdZzVKX6gsymVpKopx6iyKdWstikjsY0pcE9NLZpThS1ZV6ctRlvDLT5f3C1LY/QtaGcKLohrIS6jbzous3NTLr93Zi7Le3Iu3X92LvaDdS4SiG8uLoxiLkKQSy5PlCUuW5j0LWycxS2GoKctraSjLeyosS0CrbotUrGTLShPQTFXU3kxI1ecMR9buTEhX9ExM2PnMVFn+jFwaw8yim8lMpxzOzKqd0wyuXtWMs1/WDLkg1Uy/odOMheMQTIskCsyP5QJMlKY3jFsnLQxkKCYMcSkljEMqaQxJa2tMXWxhzH0TjA1J1NqNf1WkDUCW681C1/HNR9j3DU7Z+81WWsCNnNvFzaHcys2mXc7Nqt7QzbAf0U21oNBNu+HOjYJjC02I5AYNjyU+jVVmNQ1dZyvNaGglTXapI41JamWNTytmDWLsW41104mOQxTYTnoVog581qnOf5evzkRY9U5KmfpOUdr/jlhbxI6eHMkOox3Mjqgezo6tX87OsuDOTrjhzI6AIwlOiGQETpClPY5Y5jWOYmctjm5oJw59aSPOT6pijlQrX45m7FPOc5OKD0FU2M94laIPe5apT35Xr09CmPWPSJn8D08awk+V28cPm9zKj6FdzM+mns4Pq5/Oj7Egzg+3YcyPvyLJT4jkBM+TJT7PXaY4D2jnMU92KCrPRallz1bqYQ9Zq1sPa2xOD3STjVBCVNvQedWkkHxWq1B+l7HQQpj6EEgZw9COmswQlRvP0Jtc0FChHc/Qpl7PkKufz5CxIM9Qt2HOEL9iy1CJ5AdQliUCUKKmPJBvpzYQfegvkE2paRBd6mJQXytaEHBsTBB205LRRJTg0XvVqRF91q/Rf5e3kUNYw5GI2dIRjxrcUZVb3pGbnNrRoV3WUabe05GsH9LRseDSUbfh0VG/4s8RiqQMEZflCBGl5gLRtGc8EUNodNFS6W1RYmplUWKrW5FzrEzReZOYkkbU5pJ91a5Sf5a1kkEX/1JEmM8SidnhUo/a7VKV2+3Sm9zmkqGd3pKnHtoSrJ/YUrIg19K4IdbSv6LVEoqkEtKYpQ+Sp6YKEranAtKFqHrSVGlykmMqaVJjK17Sc+xP0nvTnVNJFOtTf5WzU0EW+xNCl8ZThhjXE4rZ6hOQmvYTlhv2U5vc7pOhneYTp17hU60f35OyYN8TuCHeE7/i3JOK5BpTmOUW06gmEVO3ZwmThehBE5QpeBNiKm5TYatjE3JsU5N+U6DUS1Tu1EGV95RC1v/URFfK1IdY2dSMGenUkRr0VJab9ZScHPDUod3rVKee6BStX+dUsyDnFLlh5hSBIyRUjCQhlJnlHZSo5heUt6cP1IXoR1STKX4UYGpzlF+rZ5RwLFgUQJPj1U2U8lVDlfuVRNbEFYYXzdWJGNnVjVnmFZIa7tWXG/HVnFzxFaGd71WnHu6VrR/ulbNg7tW6oe4VgyMr1Y4kKJWbJSPVqaYdlbgnFdWFqE1VkmlEFZ6qeNVda2xVbaxclUJT55ZPVPYWRRXAFoaWyNaIF9HWixjblo8Z5RaTWuzWl5vxVptc81afnfRWpF71Fqqf9haxoPZWueH11oOjM9aO5DAWm+Uq1qomJBa4ZxxWhahT1pFpShadKn4WWutxFmssYRZCU+wXT1T610VVxReHVs5XiZfXF40Y4BeRmejXlRrwF5db9VeYnPhXml36F54e+9ekn/1XrOD+F7ah/deBozvXjeQ315ulMheqJitXuGcjl4WoWxeRKVDXnCpEV5mrdtdprGaXQFPw2E3U/9hEVcpYh1bUGIqX3ViPWObYlFnv2Jda91iXW/wYlRz+2JPdwFjWHsJY3J/EWOZgxdjyIcWY/yLDmM1kP1ib5TlYquYy2LknK1iGaGLYkelYmJ0qTBia636YauxuWHyTtRlKVMRZglXPWYaW2hmLV+RZkdjvGZeZ+RmaWsCZ2NvE2dRcxpnQ3cfZ0d7Jmdify9njoM1Z8aHM2cEjCdnQ5AVZ4CU/ma4mOdm7pzMZiKhrGZRpYVmgalVZnutIGa9sd9l307raRhTKWr9VlhqFVuHajBft2pPY+hqa2cUa3hrNGt0b0VrY3NKa1V3TWtYe1Nrcn9aa6CDXGvfh1RrJ4xDa2uQLWuklBlr05gHawCd8movodZqYKWyapSphGqTrVJq17ESas5OzW0JUwxu81Y+bhJbcm4yX6duVmPdbnVnDm+HazFviG9Db4BzSG94d0pvfXtNb5Z/UW/Eg01vB4g+b1WMJm+ckA1vz5T7bvKY7m4TneBuPKHJbm2lqG6lqX1uqK1Mbu6xDW7HTv5xA1M9cu9WcHIQW6VyM1/dclljFXN5Z0hzjWtsc5Jvf3OOc4VzineGc5B7iHOof4lz1oODcxuIcXNrjFVzspA7c+KUKnP/mCBzHJ0Uc0Kh/3JypeByrKm2crGthnL3sUdy'), c => c.charCodeAt(0)).buffer), v => v / 65535);
  const drawWall = shape(grid(1, 1), grid(1, 1), 1, 1), drawCloth = shape(grid(72, 72), grid(72, 72), 72, 72), drawMark = shape(grid(24, 20), print, 24, 20);

  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  pictures.forEach((img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  spot.after(stage);

  // ----- The shirt and the lamp follow the pointer a little; dragging turns the shirt further -----
  let turn = 0, tip = 0, aim = 0, aimTip = 0, lampX = 0, lampY = 0, grab = null, touched = -9999, seen = true, running = false;
  const limit = (v, m) => m * Math.tanh(v / m);
  hero.addEventListener('pointermove', e => {
    if (!grab && e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect();
    aim = grab ? limit(grab.from + (e.clientX - grab.x) / spot.offsetWidth * 1.1, .42) : ((e.clientX - b.left) / b.width - .6) * .34;
    aimTip = ((e.clientY - b.top) / b.height - .5) * .12;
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
  const LOGO = [.5, .290]; // middle of the back logo on the shirt

  const frame = now => {
    if (!seen || document.hidden) { running = false; return; }
    const dpr = Math.min(devicePixelRatio, 2), W = canvas.clientWidth, H = canvas.clientHeight;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const s = stage.getBoundingClientRect(), b = spot.getBoundingClientRect();
    const home = [b.left + b.width / 2 - s.left - W / 2, H / 2 - (b.top + b.height / 2 - s.top)], full = b.height;
    let scale = full, x = home[0], y = home[1], focus = [.5, .5], lit = 1, print = 1, room = 1, extra = 0;
    if (intro) {
      began ||= now;
      const t = (now - began) / 1000;
      const out = ease(t, 1.3, 3.2), move = ease(t, 3, 4.4);
      const close = Math.min(W * .62, H * .78) / .385;
      scale = Math.exp(mix(Math.log(close * mix(.94, 1, ease(t, 0, 1.3))), Math.log(full), out));
      focus = [mix(LOGO[0], .5, out), mix(LOGO[1], .5, out)];
      x = home[0] * move;
      y = mix(0, home[1], move);
      print = ease(t, .1, .9);
      lit = ease(t, 1.35, 2.9);
      room = ease(t, 1.9, 3.7);
      extra = Math.sin(ease(t, 1.6, 4.5) * Math.PI * 2) * -.2;
      lampX = mix(-.9, 0, ease(t, 1.3, 3.6)); // the lamp swings in as the room comes up
      if (t > 3.5) endIntro();
      if (t > 4.5) { intro = false; touched = -9999; }
    }
    const idle = !grab && now - touched > 2500;
    const tx = intro ? extra : idle ? Math.sin(now / 2600) * .13 : aim, ty = idle || intro ? 0 : aimTip;
    turn = intro ? tx : turn + (tx - turn) * (idle ? .025 : .09);
    tip += (ty - tip) * .06;
    if (!intro) { lampX += ((idle ? Math.sin(now / 3700) * .25 : aim * 2.4) - lampX) * .04; lampY += ((idle ? 0 : -aimTip * 5) - lampY) * .04; }
    [[wall, drawWall], [cloth, drawCloth], [mark, drawMark]].forEach(([p, draw]) => {
      gl.useProgram(p.program);
      gl.uniform2f(p.at.size, W, H);
      gl.uniform2f(p.at.at, x, y);
      gl.uniform2f(p.at.focus, ...focus);
      gl.uniform2f(p.at.turn, turn, tip);
      gl.uniform2f(p.at.lamp, lampX, lampY);
      gl.uniform1f(p.at.scale, scale);
      gl.uniform1f(p.at.lit, lit);
      gl.uniform1f(p.at.print, print);
      gl.uniform1f(p.at.room, room);
      gl.uniform1f(p.at.time, now / 1000 % 3600);
      if (p === wall) gl.uniform2f(gl.getUniformLocation(p.program, 'fw'), w, h);
      draw();
    });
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
