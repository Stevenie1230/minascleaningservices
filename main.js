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
  // On a phone or iPad: slide a finger across the picture, or tap a spot. Up and down still scrolls the page.
  let from = null, drag = false;
  const at = x => { const r = box.getBoundingClientRect(); range.value = Math.min(Math.max((x - r.left) / r.width * 100, 0), 100); user(); };
  box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { from = e.clientX; drag = false; } });
  box.addEventListener('pointermove', e => { if (from === null) return; if (Math.abs(e.clientX - from) > 6) drag = true; if (drag) at(e.clientX); });
  box.addEventListener('pointerup', e => { if (from !== null && !drag) at(e.clientX); from = null; });
  box.addEventListener('pointercancel', () => { from = null; });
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

// ---------- Our work: a few photos, more on request. Any photo opens full size ----------
const grid = document.querySelector('.jobs');
const jobs = [...grid.children];
const more = document.querySelector('.more');
more.querySelector('button').addEventListener('click', () => {
  grid.classList.add('all');
  more.remove();
  jobs[5].querySelector('.view').focus({ preventScroll: true });
});
// The first photo grows to the full width as it comes up the screen.
const lead = jobs[0].querySelector('.ph');
function grow() {
  const top = lead.getBoundingClientRect().top;
  lead.style.setProperty('--k', still ? 1 : Math.min(Math.max((innerHeight - top) / (innerHeight * .75), 0), 1).toFixed(3));
}

// ---------- The ribbon: a line fitted to its section that draws itself as you scroll ----------
const LINES = { // points are parts of the section's width and height; a curve runs smoothly through them
  wide: [[-.04, .03], [.2, .09], [.36, .25], [.33, .43], [.14, .5], [.02, .42], [.09, .325], [.3, .29], [.47, .335], [.505, .46], [.62, .55], [.8, .53], [.93, .455], [1.06, .49]],
  tall: [[-.08, .02], [.5, .055], [.9, .13], [1.1, .22]], // stays clear of the paragraphs
};
const ribbon = document.querySelector('.ribbon'), line = ribbon.querySelector('path');
let long = 0;
function fitRibbon() {
  const w = ribbon.clientWidth, h = ribbon.clientHeight, p = LINES[w > 820 ? 'wide' : 'tall'].map(([x, y]) => [x * w, y * h]);
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
  }
  line.setAttribute('d', d);
  long = line.getTotalLength();
  line.style.strokeDasharray = long;
  drawRibbon();
}
function drawRibbon() {
  const b = ribbon.getBoundingClientRect(), k = still ? 1 : Math.min(Math.max((innerHeight * .8 - b.top) / (b.height * (b.width > 820 ? .72 : .3)), 0), 1);
  line.style.strokeDashoffset = long * (1 - k);
}
let due = false;
addEventListener('scroll', () => {
  if (due) return;
  due = true;
  requestAnimationFrame(() => { due = false; grow(); drawRibbon(); });
}, { passive: true });
addEventListener('resize', grow);
new ResizeObserver(fitRibbon).observe(ribbon);
grow();

const viewer = document.querySelector('.viewer');
let shown = 0, opener = null;
function showJob(i) {
  shown = (i + jobs.length) % jobs.length;
  const small = jobs[shown].querySelector('img'), old = viewer.querySelector('img'), fresh = old.cloneNode();
  fresh.src = small.src;
  fresh.alt = small.alt;
  old.replaceWith(fresh); // a new picture plays the fade
  viewer.querySelector('h3').textContent = jobs[shown].querySelector('h3').textContent;
  viewer.querySelector('figcaption p').textContent = jobs[shown].querySelector('p').textContent;
  viewer.querySelector('.count').textContent = `Photo ${shown + 1} of ${jobs.length}`;
}
jobs.forEach((li, i) => li.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { opener = b; showJob(i); viewer.showModal(); })));
viewer.querySelector('.shut').addEventListener('click', () => viewer.close());
viewer.querySelector('.prev').addEventListener('click', () => showJob(shown - 1));
viewer.querySelector('.next').addEventListener('click', () => showJob(shown + 1));
viewer.addEventListener('close', () => opener.focus({ preventScroll: true }));
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') showJob(shown - 1); if (e.key === 'ArrowRight') showJob(shown + 1); });
let from = null;
viewer.addEventListener('pointerdown', e => { from = e.target.closest('button') ? null : e.clientX; });
viewer.addEventListener('pointerup', e => { if (from !== null && Math.abs(e.clientX - from) > 45) showJob(shown + (e.clientX < from ? 1 : -1)); from = null; });

// ---------- About us: a few photos with Back and Next ----------
const show = document.querySelector('.show'), slides = [...show.querySelectorAll('img')];
let slide = 0;
function setSlide(i) {
  slide = (i + slides.length) % slides.length;
  slides.forEach((p, n) => { p.classList.toggle('on', n === slide); p.setAttribute('aria-hidden', n !== slide); });
  show.querySelector('.show-name').textContent = slides[slide].alt;
  show.querySelector('.steps span').textContent = `Photo ${slide + 1} of ${slides.length}`;
}
const [slideBack, slideNext] = show.querySelectorAll('.btn');
slideBack.addEventListener('click', () => setSlide(slide - 1));
slideNext.addEventListener('click', () => setSlide(slide + 1));
setSlide(0);

// ---------- Before and after: two buttons for people who would rather not drag ----------
document.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', () => {
  const box = b.closest('.ba-box').querySelector('.ba'), range = box.querySelector('input');
  box.classList.add('step');
  range.dispatchEvent(new Event('pointerdown'));
  range.value = b.dataset.to;
  range.dispatchEvent(new Event('input'));
  setTimeout(() => box.classList.remove('step'), 750);
}));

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
// Productions, Homes and Businesses open the form with that choice made.
document.querySelectorAll('[data-pick]').forEach(a => a.addEventListener('click', () => setForm(a.dataset.pick)));
setForm('production');

// ---------- Quote form: writes an email for the visitor to send ----------
const EMAIL = 'info@minascleaningservices.net', COPY = 'minascleaningservices19@gmail.com'; // a request goes to the first, with a copy to the second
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
  location.href = `mailto:${EMAIL}?cc=${COPY}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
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

// ---------- The uniform, and the intro: logo on black, the light comes on, zoom out to the shirt, shirt moves aside ----------
// images/shirt.webp is the owner's picture of the uniform from the back, cut out. images/shirt-depth.bin says how far each point of it stands out,
// so he can turn to the right, and images/shirt-light.webp holds the shape and the edges for the light.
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
  const [bin, ...pictures] = await Promise.all([fetch(d.depth).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), load(spot.querySelector('img').src), load(d.light), load(d.logo)]);

  // The picture is 1503 by 1046. x runs right, y up and z toward the viewer, in metres; METRE is how many pixels of the picture one metre is.
  const css = getComputedStyle(hero), number = (name, or) => parseFloat(css.getPropertyValue(name)) || or; // styles.css sets the look: --turn, --cloth, --ink, --glow-end
  const PIC = [1503, 1046], PIVOT = [740, 420], METRE = 1800, FAR = 2, REST = number('--turn', 18), CLOTH = number('--cloth', .6), INK = number('--ink', .5), GLOW = number('--glow-end', 50), MARK = [749, 388], TOP = .5 * 1046 / 1503, COLS = 300, ROWS = 209;
  const high = new Uint16Array(bin), depth = n => high[n] / 65535 * .5 - .25;
  const seenAt = (px, py, z, deg) => { // where a point of the picture lands once he has turned, in picture widths from the middle
    const r = deg * Math.PI / 180, x = (px - PIVOT[0]) / METRE, y = (PIVOT[1] - py) / METRE, k = FAR / (FAR - x * Math.sin(r) - z * Math.cos(r));
    return [((x * Math.cos(r) - z * Math.sin(r)) * k * METRE + PIVOT[0]) / PIC[0] - .5, .5 * PIC[1] / PIC[0] - (PIVOT[1] - y * k * METRE) / PIC[0]];
  };
  const markZ = depth(Math.round(MARK[1] / PIC[1] * (ROWS - 1)) * COLS + Math.round(MARK[0] / PIC[0] * (COLS - 1)));

  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 p; uniform vec2 size, at; uniform float scale, lay, turn; out vec2 U; out vec2 S;
    void main() {
      U = p.xy;
      vec2 q = vec2(p.x * 1503. - 740., 420. - p.y * 1046.) / 1800.; float z = (p.z * .5 - .25) * lay, c = cos(turn), s = sin(turn);
      float far = q.x * s + z * c, k = 2. / (2. - far);
      S = vec2((q.x * c - z * s) * k * 1800. + 740., 420. - q.y * k * 1800.) / 1503. * vec2(1., -1.) + vec2(-.5, .5 * 1046. / 1503.);
      gl_Position = vec4((S * scale + at) * 2. / size, -far, 1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec2 U; in vec2 S; out vec4 o;
    uniform sampler2D photo, light, logo; uniform vec2 lamp, size, at; uniform float lit, print, dim, scale, turn, cloth, inked;
    void main() {
      vec4 t = texture(photo, U); vec3 map = texture(light, U).rgb; vec2 l = (U * vec2(1503., 1046.) - vec2(470., 170.)) / vec2(560., 436.);
      vec4 ink = l.x > 0. && l.x < 1. && l.y > 0. && l.y < 1. ? texture(logo, l) : vec4(0.);
      vec3 col = pow(t.rgb / max(t.a, .02), vec3(2.2));
      vec3 n = vec3(map.xy * 2. - 1., 0.); n.z = sqrt(max(0., 1. - dot(n.xy, n.xy)));
      n = vec3(n.x * cos(turn) - n.z * sin(turn), n.y, n.x * sin(turn) + n.z * cos(turn));
      vec2 a = (S - vec2(-.02, .10) - lamp * .14) * vec2(1.9, 1.8); float pool = .68 + .62 * exp(-dot(a, a));        // a soft lamp on the back
      float side = .84 + .5 * max(dot(n, normalize(vec3(-.62 + lamp.x * .3, .5, .55))), 0.) - .16;                 // a little more from the upper left
      col *= mix(pool * side, .86 + .1 * pool, ink.a) * mix(vec3(1.), mix(cloth * vec3(.88, .97, 1.32), inked * vec3(.80, .94, 1.22), ink.a), dim);
      float edge = map.b * (1. - ink.a) * smoothstep(-.30, .12, S.y) * (.55 + .45 * abs(n.x)) * mix(1., cloth, dim);
      col += vec3(.55, .72, 1.) * edge * .30;                                                                      // thin light around the shirt
      col = pow(col, vec3(1. / 2.2));
      float seen = smoothstep(0., 1., lit * 2.3 - (S.x + .5) * 1.3);                                              // the light comes on from the left
      seen *= smoothstep(0., .02, U.y) * (1. - smoothstep(.86, 1., U.y));                                                                           // the neck fades out at the top of the picture
      float A = t.a * seen;
      o = vec4(mix(ink.rgb * print * t.a, col * t.a, seen), max(A, ink.a * print));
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
  const at = name => gl.getUniformLocation(program, name), dyn = Object.fromEntries(['size', 'at', 'lamp', 'scale', 'lay', 'lit', 'print', 'dim', 'turn', 'cloth', 'inked'].map(k => [k, at(k)]));
  ['photo', 'light', 'logo'].forEach((n, i) => gl.uniform1i(at(n), i));

  // ----- A net over the picture, raised by the depth of each point -----
  const net = new Float32Array(COLS * ROWS * 3), corners = [];
  for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, i++) {
    net.set([x / (COLS - 1), y / (ROWS - 1), high[i] / 65535], i * 3);
    if (x < COLS - 1 && y < ROWS - 1) corners.push(i, i + COLS, i + 1, i + 1, i + COLS, i + COLS + 1);
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, net, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  pictures.forEach((img, i) => {
    if (innerWidth < 700 && img.naturalWidth > 1600) { // phones do not need the full size
      const c = document.createElement('canvas'), k = 1504 / img.naturalWidth;
      c.width = 1504;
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
    const mark = seenAt(...MARK, markZ, REST);
    const home = [b.left + b.width / 2 - s.left - W / 2 + mark[0] * full, H / 2 - (b.top + b.height / 2 - s.top) + mark[1] * full]; // where the print ends up
    let moved = 1, scale = full, x = home[0], y = home[1], lay = 1, lit = 1, print = 0, dim = 1;
    if (intro) {
      began ||= now;
      const t = (now - began) / 1000;
      const out = ease(t, 1.5, 3.7), move = ease(t, 3.2, 4.8), drop = ease(t, 3.7, 5.2); // aside first, then down under the menu bar
      const close = Math.min(W * .62, H * .78) / (530 / 1503);
      scale = Math.exp(mix(Math.log(close * mix(.86, 1.06, ease(t, 0, 1.9))), Math.log(full), out));
      moved = drop;
      x = home[0] * move;
      y = home[1] * drop;
      print = ease(t, .1, .9);
      lay = ease(t, 1.1, 2.3); // the flat logo takes the shape of his back
      lit = ease(t, 1.45, 3.1);
      turn = REST * ease(t, 2.5, 4.9);
      dim = ease(t, 3.3, 4.9);
      hero.style.setProperty('--glow', lit * lit);
      hero.style.setProperty('--glow-x', 50 + (GLOW - 50) * move + '%');
      if (t > 4) endIntro();
      if (t > 5.2) { intro = false; touched = -9999; hero.style.removeProperty('--glow-x'); }
    } else {
      const idle = now - touched > 2500;
      lampX += ((idle ? Math.sin(now / 3700) * .3 : aimX) - lampX) * .04;
      lampY += ((idle ? 0 : aimY) - lampY) * .04;
      turn = REST + lampX * 4;
    }
    const now_ = seenAt(...MARK, markZ * lay, turn); // the print stays put while he turns around it
    x -= now_[0] * scale;
    y -= now_[1] * scale;
    if (intro) { // while he is in the middle, keep the top of the picture out of sight
      const rest = home[1] - mark[1] * full + TOP * full, gap = mix(H / 2 + .012 * scale, rest, moved) - (y + TOP * scale), soft = 60 * (1 - moved);
      y += (gap + Math.hypot(gap, soft)) / 2;
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(dyn.size, W, H);
    gl.uniform2f(dyn.at, x, y);
    gl.uniform2f(dyn.lamp, lampX, lampY);
    Object.entries({ scale, lay, lit, print, dim, turn: turn * Math.PI / 180, cloth: CLOTH, inked: INK }).forEach(([k, v]) => gl.uniform1f(dyn[k], v));
    gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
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
