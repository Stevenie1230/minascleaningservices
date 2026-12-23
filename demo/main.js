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
  requestAnimationFrame(() => { due = false; grow(); drawRibbon(); goIn(); });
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
  }, { threshold: .1 }).observe(box);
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

// ---------- Homepage: scrolling plays the wash, the spray fills the screen, and it clears to a clean front walk ----------
const deep = document.querySelector('.deep'), scene = deep.querySelector('.scene'), film = scene.querySelector('canvas'), man = scene.querySelector('.man'), ink = film.getContext('2d'), ink2 = man.getContext('2d');
const mist = scene.querySelector('.mist'), home = scene.querySelector('.home'), second = scene.querySelector('.second');
const WALL = 40, FILM = 56, ALL = 84; // pictures 0 to 39 show the wall, 40 to 55 the wand up close; the last 28 are the crew member cut out, who stands in front of the name
const part = (p, a, b) => { const k = Math.min(Math.max((p - a) / (b - a), 0), 1); return k * k * (3 - 2 * k); };
const straight = (p, a, b) => Math.min(Math.max((p - a) / (b - a), 0), 1);
const sets = {}; // one set of pictures for wide screens, one for tall ones
let begun = still ? 16 : 0, drawn = '';
function pictures(kind) {
  if (sets[kind]) return sets[kind];
  const set = sets[kind] = Array(ALL).fill(null);
  const load = i => new Promise(ok => { const im = new Image(); im.onload = () => { set[i] = im; drawn = ''; goIn(); ok(); }; im.onerror = ok; im.src = window.WASH ? window.WASH[kind][i] : `images/wash/${kind}${i < FILM ? '' : 'c'}${String(i < FILM ? i : i - FILM).padStart(2, '0')}.webp`; });
  // the opening first, then every eighth picture, so the wash already moves while the rest arrives
  const rank = i => i < 17 ? i : i >= FILM && i < FILM + 17 ? i - FILM + .5 : i % 8 ? 200 + i : 100 + i;
  const order = [...Array(ALL).keys()].sort((a, b) => rank(a) - rank(b));
  const next = async () => { while (order.length) await load(order.shift()); };
  load(0).then(() => Promise.all([next(), next(), next(), next()]));
  return set;
}
function goIn() {
  const box = deep.getBoundingClientRect(), W = scene.clientWidth, H = scene.clientHeight;
  if (box.bottom < 0) return;
  const p = straight(scene.offsetTop, 0, box.height - H), tall = W / H < .9, set = pictures(tall ? 'p' : 'l');
  const near = p > .45, at = still ? (near ? FILM - 1 : begun) : near ? WALL + Math.round(straight(p, .45, .66) * (FILM - WALL - 1)) : Math.round(begun + straight(p, 0, .43) * (WALL - 1 - begun));
  let i = at; while (i > 0 && !(set[i] && (i > 27 || set[FILM + i]))) i--; // the closest picture that has arrived
  const pan = near ? .5 : tall ? .35 : .12 + .7 * part(p, .04, .43), zoom = still ? 1 : 1 + 3.2 * part(p, .6, .78) ** 1.5;
  const key = [i, W, H, pan.toFixed(3), zoom.toFixed(3)].join();
  if (set[i] && key !== drawn && p < .84) {
    drawn = key;
    const d = Math.min(devicePixelRatio || 1, 2), im = set[i];
    if (film.width !== Math.round(W * d) || film.height !== Math.round(H * d)) { film.width = Math.round(W * d); film.height = Math.round(H * d); }
    const s = Math.max(film.width / im.width, film.height / im.height), w = im.width * s, h = im.height * s;
    // closing in on the water leaving the wand
    const cx = film.width * .14, cy = film.height * .68;
    ink.setTransform(zoom, 0, 0, zoom, cx - cx * zoom, cy - cy * zoom);
    ink.drawImage(im, (film.width - w) / 2, (film.height - h) * pan, w, h);
    if (man.width !== film.width || man.height !== film.height) { man.width = film.width; man.height = film.height; }
    ink2.clearRect(0, 0, man.width, man.height);
    const cut = i < 28 && p < .16 && set[FILM + i];
    if (cut) ink2.drawImage(cut, (film.width - w) / 2, (film.height - h) * pan, w, h);
  }
  scene.style.setProperty('--go', 1 - part(p, .04, .14));
  scene.querySelector('.first').style.visibility = p > .14 ? 'hidden' : '';
  scene.querySelector('.down').style.visibility = p > .14 ? 'hidden' : '';
  scene.style.setProperty('--say', part(p, .2, .28) * (1 - part(p, .56, .64)));
  // mist: a short breath between the two shots, then the spray fills everything
  mist.style.opacity = Math.max(part(p, .4, .45) * (1 - part(p, .45, .51)), part(p, .66, .78));
  const t = part(p, .8, .9), u = part(p, .86, .94);
  home.style.visibility = t ? 'visible' : 'hidden'; home.style.opacity = t;
  home.style.setProperty('--in', still ? 1 : 1.18 - .18 * part(p, .8, 1));
  second.style.visibility = u ? 'visible' : 'hidden'; second.style.opacity = u;
  second.style.translate = still ? 'none' : `0 ${(1 - u) * 40}px`;
}
// on opening, the first seconds of the wash play by themselves
if (!still) {
  let t0 = 0;
  const roll = now => { t0 = t0 || now; begun = Math.min(Math.floor((now - t0) / 115), 16); goIn(); if (begun < 16) requestAnimationFrame(roll); };
  const go = () => { const s = Object.values(sets)[0]; if (s && s.slice(0, 17).every(Boolean) && s.slice(FILM, FILM + 17).every(Boolean)) requestAnimationFrame(roll); else setTimeout(go, 120); };
  go();
}
// the round arrow plays the whole scene
scene.querySelector('.down').addEventListener('click', e => {
  e.preventDefault();
  const from = scrollY, to = deep.offsetTop + .97 * (deep.offsetHeight - scene.offsetHeight), t0 = performance.now();
  if (still) return scrollTo({ top: to, behavior: 'instant' });
  let stop = false;
  ['wheel', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, () => { stop = true; }, { once: true, passive: true }));
  const step = now => { const k = Math.min((now - t0) / 6500, 1); scrollTo({ top: from + (to - from) * k, behavior: 'instant' }); if (k < 1 && !stop) requestAnimationFrame(step); };
  requestAnimationFrame(step);
});
addEventListener('resize', goIn);
goIn();
