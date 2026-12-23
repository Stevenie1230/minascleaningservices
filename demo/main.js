const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = ['Downtown glass', 'The house', 'Before and after', 'Pick your place', 'Photo wall', 'Airplane'];
$$('.bio').forEach(p => p.textContent = 'Professional cleaning and restoration for TV and film productions, businesses and homes across Southern California.');
$$('.act').forEach(d => d.innerHTML = '<button type="button" class="quote">Get a quote</button><a href="tel:+18779406462">Call us</a>');
let timer;
function say(t) { const n = $('.note'); n.textContent = t; n.classList.add('up'); clearTimeout(timer); timer = setTimeout(() => n.classList.remove('up'), 3200); }
$$('.quote').forEach(b => b.addEventListener('click', () => say('The quote form comes with the full site.')));

// choosing a model
let now = -1;
const models = $$('.m'), picks = $$('.pick button');
function show(i) {
  if (i === now) return; now = i;
  models.forEach((m, k) => m.classList.toggle('on', k === i));
  picks.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.setAttribute('aria-label', `Model ${k + 1}, ${NAMES[k]}`); });
  $('.pick p').textContent = `${i + 1}. ${NAMES[i]}`;
  history.replaceState(null, '', '#' + (i + 1));
  if (i === 0) photo(0); if (i === 4) rest = performance.now() + 2500; if (i === 2) sweep(100, 50, 1900, 500);
}
picks.forEach((b, i) => b.addEventListener('click', () => show(i)));
addEventListener('hashchange', () => show(Math.min(Math.max((+location.hash.slice(1) || 1) - 1, 0), 5)));
addEventListener('keydown', e => { if (e.key === 'ArrowRight') show((now + 1) % 6); if (e.key === 'ArrowLeft') show((now + 5) % 6); });

// 1: the photo changes window by window
const SHOTS = [['job-glass', 'Window cleaning downtown'], ['job-garage', 'LA Convention Center'], ['job-house', 'Private home']], panes = $('.panes');
let at = -1, every;
for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.style.setProperty('--i', i); d.innerHTML = SHOTS.map(s => `<img src="images/${s[0]}.jpg" alt="">`).join(''); panes.append(d); }
function photo(i) {
  $$('.panes div').forEach(d => $$('img', d).forEach((im, k) => {
    if (k === i) { im.style.transition = 'none'; im.className = ''; im.offsetWidth; im.style.transition = ''; im.className = 'here'; } else im.className = k === at && at !== i ? 'gone' : 'gone';
  }));
  at = i; $('.cap b').textContent = SHOTS[i][1]; clearInterval(every);
  if (!calm) every = setInterval(() => now === 0 && photo((at + 1) % 3), 6000);
}
$('.next').addEventListener('click', () => photo((at + 1) % 3));

// 2: the name stands behind the house and shifts a little with the mouse
const house = $('.house');
if (!calm) house.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; house.style.setProperty('--mx', (e.clientX / innerWidth - .5) * 2); house.style.setProperty('--my', (e.clientY / innerHeight - .5) * 2); });

// 3: wipe the dirty door clean
const door = $('.door'); let pos = 100, run = 0, held = false;
const put = p => { pos = Math.min(Math.max(p, 0), 100); door.style.setProperty('--p', pos); };
function sweep(from, to, ms, wait = 0) { const id = ++run; put(from); if (calm) return put(to); const t0 = performance.now() + wait; requestAnimationFrame(function f(t) { if (id !== run) return; const k = Math.min(Math.max((t - t0) / ms, 0), 1), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2; put(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); }); }
door.addEventListener('pointerdown', e => { if (e.target.closest('a,button,.card')) return; held = true; run++; door.setPointerCapture(e.pointerId); put(e.clientX / innerWidth * 100); });
door.addEventListener('pointermove', e => held && put(e.clientX / innerWidth * 100));
['pointerup', 'pointercancel'].forEach(n => door.addEventListener(n, () => held = false));
$$('.ba button').forEach(b => b.addEventListener('click', () => sweep(pos, +b.dataset.to, 1100)));

// 4: three pictures, the chosen one opens wide
const cols = $$('.cols button');
const open = b => cols.forEach(c => c.classList.toggle('on', c === b));
cols.forEach(b => { b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && open(b)); b.addEventListener('focus', () => b.matches(':focus-visible') && open(b)); b.addEventListener('click', e => { if (b.classList.contains('on') && e.target.closest('em')) say('The quote form comes with the full site.'); open(b); }); });

// 5: a curved wall of big job photos: drag it, or press Back and Next
const wall = $('.wall'), rotor = $('.rotor'), PICS = [['job-aircraft', 'Film set airplane'], ['job-house', 'Private home'], ['job-glass', 'Window cleaning downtown'], ['job-walkway', 'Front walk'], ['job-garage', 'LA Convention Center'], ['job-restaurant', 'Restaurant'], ['after-door', 'After a film shoot'], ['job-windows', 'Window cleaning'], ['job-street', 'Before the crew arrives'], ['job-tent', 'Outdoor event']];
const N = 20, STEP = 360 / N, cards = [...Array(N)].map((_, i) => { const im = new Image(); im.src = `images/${PICS[i % 10][0]}.jpg`; im.alt = ''; rotor.append(im); return im; });
let turn = 0, speed = 0, last = 0, grab = null, R = 0, goal = null, rest = 0, front = -1;
function size() { const w = cards[0].offsetWidth; R = w * 1.06 / (2 * Math.tan(Math.PI / N)); cards.forEach((c, i) => c.style.transform = `rotateY(${-i * STEP}deg) translateZ(${-R}px)`); }
wall.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; grab = e.clientX; goal = null; wall.setPointerCapture(e.pointerId); });
wall.addEventListener('pointermove', e => { if (grab === null) return; speed = -(e.clientX - grab) / R * 57.3; turn += speed; grab = e.clientX; });
['pointerup', 'pointercancel'].forEach(n => wall.addEventListener(n, () => { grab = null; rest = performance.now() + 4000; }));
const step = d => { goal = (Math.round((goal ?? turn) / STEP) + d) * STEP; speed = 0; };
$('.back').addEventListener('click', () => step(-1)); $('.fwd').addEventListener('click', () => step(1));
addEventListener('resize', size); size();
requestAnimationFrame(function spin(t) {
  const dt = Math.min((t - last) / 16.7, 3); last = t;
  if (now === 4) {
    if (goal !== null) { turn += (goal - turn) * (calm ? 1 : 1 - .88 ** dt); if (Math.abs(goal - turn) < .02) { turn = goal; goal = null; rest = t + 8000; } }
    else if (grab === null) { speed *= .94 ** dt; turn += (speed + (calm || t < rest ? 0 : .04)) * dt; }
    rotor.style.transform = `translateZ(${R}px) rotateY(${turn}deg)`;
    cards.forEach((c, i) => { const a = Math.abs(((turn - i * STEP) % 360 + 540) % 360 - 180); c.style.visibility = a > 58 ? 'hidden' : 'visible'; });
    const f = ((Math.round(turn / STEP) % 10) + 10) % 10; if (f !== front) { front = f; $('.turns b').textContent = PICS[f][1]; }
  }
  requestAnimationFrame(spin);
});

// 6: up to the airplane and through its door
const air = $('.air'), into = $('.into');
into.addEventListener('click', () => { into.textContent = air.classList.toggle('in') ? 'Back outside' : 'Go inside'; });
show(Math.min(Math.max((+location.hash.slice(1) || 1) - 1, 0), 5));
