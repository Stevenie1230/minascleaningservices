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


// ---------- Service area map: check a city or ZIP against the radius ----------
const near = document.getElementById('near-me');
const nearOut = document.getElementById('near-out');
const found = document.getElementById('found');
const REACH = +near.dataset.miles;
let places; // places.js holds every California ZIP; it loads the first time someone checks
function loadPlaces() {
  return places ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = '../places.js';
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


// ---------- The opening ----------
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], hero = $('.hero');
// a curved wall of big job photos: drag it, or press Back and Next
const rotor = $('.rotor'), PICS = [['job-aircraft', 'Film set airplane'], ['job-house', 'Private home'], ['job-glass', 'Window cleaning downtown'], ['job-walkway', 'Front walk'], ['job-garage', 'LA Convention Center'], ['job-restaurant', 'Restaurant'], ['after-door', 'After a film shoot'], ['job-windows', 'Window cleaning'], ['job-street', 'Before the crew arrives'], ['job-tent', 'Outdoor event']];
const N = 20, STEP = 360 / N, cards = [...Array(N)].map((_, i) => { const im = new Image(); im.src = `../images/${PICS[i % 10][0]}.jpg`; im.alt = ''; rotor.append(im); return im; });
let turn = 0, speed = 0, last = 0, grab = null, R = 0, goal = null, rest = performance.now() + 2500, front = -1, near = true;
new IntersectionObserver(s => { near = s.at(-1).isIntersecting; }).observe(hero);
function size() { const w = cards[0].offsetWidth; R = w * 1.06 / (2 * Math.tan(Math.PI / N)); cards.forEach((c, i) => c.style.transform = `rotateY(${-i * STEP}deg) translateZ(${-R}px)`); }
hero.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; grab = e.clientX; goal = null; hero.setPointerCapture(e.pointerId); });
hero.addEventListener('pointermove', e => { if (grab === null) return; speed = -(e.clientX - grab) / R * 57.3; turn += speed; grab = e.clientX; });
['pointerup', 'pointercancel'].forEach(n => hero.addEventListener(n, () => { grab = null; rest = performance.now() + 4000; }));
const step = d => { goal = (Math.round((goal ?? turn) / STEP) + d) * STEP; speed = 0; };
$('.back').addEventListener('click', () => step(-1)); $('.fwd').addEventListener('click', () => step(1));
addEventListener('resize', size); size();
requestAnimationFrame(function spin(t) {
  const dt = Math.min((t - last) / 16.7, 3); last = t;
  if (near) {
    if (goal !== null) { turn += (goal - turn) * (still ? 1 : 1 - .88 ** dt); if (Math.abs(goal - turn) < .02) { turn = goal; goal = null; rest = t + 8000; } }
    else if (grab === null) { speed *= .94 ** dt; turn += (speed + (still || t < rest ? 0 : .04)) * dt; }
    rotor.style.transform = `translateZ(${R}px) rotateY(${turn}deg)`;
    cards.forEach((c, i) => { const a = Math.abs(((turn - i * STEP) % 360 + 540) % 360 - 180); c.style.visibility = a > 58 ? 'hidden' : 'visible'; });
    const f = ((Math.round(turn / STEP) % 10) + 10) % 10; if (f !== front) { front = f; $('.turns b').textContent = PICS[f][1]; }
  }
  requestAnimationFrame(spin);
});
}
grid.classList.add('all'); more.hidden = true; // the gallery shows every photo
