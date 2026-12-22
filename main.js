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
// images/shirt.webp is the owner's photo of the shirt, on a sheet turned black. The drawn logo of the first seconds melts into the print in the photo.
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
  const pictures = await Promise.all([load(spot.querySelector('img').src), load(spot.dataset.logo)]);

  const common = `#version 300 es
    precision highp float;
    uniform sampler2D shirt, logo; uniform vec2 size, at, lamp; uniform float scale, lay, lit, print, dim, time;
    const vec2 focus = vec2(.4945, .4649); // middle of the print, measured in photo widths from the top left
    `;
  const place = `
    vec4 put(vec2 u) { return vec4(((u - focus) * vec2(scale, -scale) + at) * 2. / size, 0., 1.); }`;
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
    const at = Object.fromEntries(['size', 'at', 'lamp', 'scale', 'lay', 'lit', 'print', 'dim', 'time', 'pixels'].map(k => [k, gl.getUniformLocation(program, k)]));
    return { program, at };
  };
  // the photo, with one soft light on the print and the rest falling into the dark
  const photo = make(`
    in vec2 u; void main() { gl_Position = vec4(u * 2. - 1., 0., 1.); }`, `
    out vec4 o; uniform vec2 pixels; const vec3 edge = vec3(5., 7., 15.) / 255.; // edge: the page colour
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 p = gl_FragCoord.xy / pixels, c = ((p - .5) * size - at) / scale, s = vec2(c.x, -c.y) + focus, t = vec2(s.x, s.y / 1.111);
      vec2 inside = smoothstep(vec2(0.), vec2(.09, .05), t) * smoothstep(vec2(0.), vec2(.05), 1. - t);
      vec3 col = pow(texture(shirt, clamp(t, .001, .999)).rgb, vec3(2.2));
      col = mix(vec3(.0052, .0054, .0060), col, inside.x * inside.y);
      float bright = smoothstep(.16, .5, dot(col, vec3(.3, .6, .1)));
      vec2 a = (c - vec2(.03, .05) - lamp * .12) * vec2(1.75, 1.95); float spot = exp(-dot(a, a));
      float dark = mix(1., .30 + .70 * smoothstep(-.60, -.20, c.x), dim);
      col *= mix(.20, 1.25, spot) * mix(1., mix(.37, .74, bright), dim) * mix(dark, 1., bright * .5);
      col = mix(vec3(dot(col, vec3(.25, .6, .15))), col, .82); // a touch less blue, closer to black
      col = pow(col * lit, vec3(1. / 2.2));
      col = mix(edge * lit, col, smoothstep(0., .24, p.y));
      o = vec4(col + (hash(gl_FragCoord.xy + time) - .5) / 140. * lit, 1.);
    }`);
  const mark = make(`${place}
    in vec2 u, to; out vec2 L;
    void main() { L = u; gl_Position = mix(put(vec2(.3176, .3206) + u * vec2(.3538, .2885)), put(to), lay); }`, `
    in vec2 L; out vec4 o;
    void main() { o = texture(logo, L) * print * (1. - smoothstep(.40, .92, lit)); }`);

  // ----- Shapes: one square for the photo, and the logo laid exactly over the print -----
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
  const print = Array.from(new Uint16Array(Uint8Array.from(atob('+FBhUiBV7VEXWYRRW10bUfthu1BJZ2lQiWsxUNJu1FClcspRMXdLUq96n1Jrfe9SsIBeU06F+lMNiotUjI3+VN+QRlX4kxJVdJZIVDmZnlOrnExTOKAQU9Kj5FIup89S1arOUq1QIlbSVLJV9FgOVYddH1T9YbBTXWejU8NrqlP3blpUYnJqVYd2BVb/eUZWpnyNVnp/31Y6gzdX84eJV7uL6FcdjylYXJLwV3KVXVfTmMxWrpyoVk6gg1beo15WSKdFVuaqUFZLUMhZW1R6WaRYmliOXftW32FmVkdmJVdma2lX+27JV+dxw1jSdIlZ63fIWf16+1kXfkNafoF0WoeFk1qViZ1aE421Wp+Qhlo5lB5ahJi4WaSckFlgoKBZ6KOKWUangFnvqopZ8U+kXcNTjl1pV1VdjF2TWrZh8lmTZZNav2meW7ZtIFxhcK1cunJZXd916126eRteRn0DXi2B9V0rhRpeo4gMXsiL411Oj6JdmpNqXWKYFl2SnP9ceaACXe2j3lw7p+Zc5KoDXbxPXGFBU4JhulZWYfJa+GAdYZBePmU8XpFoOV9xa21ggW5AYfRxc2GddZJhmHmXYTN9e2EqgYNhN4V1YeGIY2F/jHlh949oYbuTAWEjmJxgfJycYG6gemD1o0xgJadMYMuqlmC1T9NkJlMXZX9WJmWEWgFlG1+LZI9k+2IcaChjE2sqZH1u+GQZckNlj3VMZVB5F2VCfeRkJIH0ZOSE+mTHiCxlz4xHZaGQFWUBlIhk6JdIZEicOWQooApkyqP3YwmnCGSqqlRk0U8uaHFTfGinVsdohFreaOdeuGh2YxVohmfQZxNrOmh9bq1oIXLuaH91/WjleMho8XyQaPiAnWjQhNNologfaZKM+miWkLJoL5Q2aOWX72frm/ZnyJ/+Z32jJ2jTpgxoeKooaN9PtWvbU9drF1c+bLJakWzrXp9s5WJnbL1mR2zKak5saG57bC5yq2yudahs93h7bNF8cmyygHlslISMbG6IpGx+jHFsgJAsbDSU3mvml5VrmJvda2qfPWwroyNsl6bFa0yq7GvPT1hvEFRTb7RXm28EWwlw2V70b+Jiu2+sZsJvnGrGb0xu4G83cgNw53UCcFV53m80fdhv0oDXb3OE5G+NiPFvqYy5b3+Qcm81lCFv1JcNb1Gbbm8jn+Fv+qLLb4mmoW9QqsRvnk8rcxNUJnMhWIFzJVvUc5VekXMBYydzy2Zoc5tqjHM2bnxzL3KPc+Z1dXNteSxzXn0sc/uAOnOhhGlzz4iic66MenNikF5zDpT6cpiX2XIsmylzQJ+McxujfnObplhzXqpsc4pPO3cSVGB3GliIdzhbgXePXoN39mImd8dmcXeXao13N24+dxZyUXeodTV3XXnydml9Q3cIgTV34oT2dg+JGXemjCV3S5CDd/iTVXdfl812S5v1dsWfH3dZo/d2lKbZdlGq83aTT0x7+1NZe89XIXtpW9168V78evJi1Hq6ZjV7k2ple0luNnsTci97SXXbeht5sXp8fY97CIG5e/GE6Ho7idZ6r4zVekCQOnv8k2p7NZeCeoObnnoSoMh6aKOpen6mp3pIqst6hE/sfuBT536LV79+ZVuDfhNfjX7gYph+p2bafoVqCH9IbiZ/KHIlf0p1kH4VeY1+en1BfxCBfX/thPJ+A4mufmOMqX4SkM5+35O6fhWXLH5ym0t++J9jfnajX36opoR+ZqqpfnxPI4LNUxuCgFcWgilbDIL2XviB2WL3gaZmD4J2ajSCQW5VghRyY4K+dTuCmnlUgnx9hYIVgZGC34RXgqeIJoJKjBSCCZD2gdCT0oFQl+SBQZsTgmifFoIYoyOCkKZDgniqTIJ0T6qFsFOdhWZXlIUEW4yF0F6FhblieIWTZpeFamrJhTxu8oUAcgyGvnX+had5BIZtfQ2GCYEOhtqE94WZiNuFYIy8hRuQjIXRk5aFcpfDhTGbzYUEn7mFrqLIhUam5YVhquuFYk92iY1TZIk6V1uJ4VpPiYhePolmYiqJdGZciXRqxYk/bgyK+HERiq516ol/edGJPX3Oid2A1InNhM+JooipiXaMhoktkGGJ3pNriZ6XlIlbm6aJBZ+SiZmilIkspqaJTKqviUtPQY1qUy6ND1ckjZlaAo0WXs6MC2K+jIFm+YzUapqNV27MjT5xho2WdEmNlHhhjZR8gI1fgIiNW4SPjfeHXo3/iwiNBJDyjPSTCY32lyaNvZtGjS6fXY2iol6NKqZrjUGqdo1FT9mQR1PbkNlWzZAzWpGQ1l2BkBdiwZDkZmCRFWu/kV5uZ5GicKGQu3Lvj+t14Y/OeXqQqX3XkAmD+5BihxiRk4vNkBWQzpAQlAuREJgVkfybA5FynwmRvKIUkTqmHJEyqhuRPU+BlCxTepSsVmeUJlpRlANekpSvYkGVPGfVlSVrv5W1bkaVqHGklC90NJQhdz2UXHp1lEh+npTgg7iUkIislNGMXZTfkH6UcpThlCOYCpX2m+CUep+/lO6ivJRmpsCUSarClCpPGJgXUxSYtFYXmIZaMpipXqWYNWNymVVnqpk6a3aZWm8PmWJz0JhjdqWYCnldmNZ8KZgXgS+Y+4X9l7GKhJfcjj+XQZKDl1SVCph0mFiY+JtJmIKfQJgUo0GYj6ZHmGmqSJgcTwicEVMMnMpWI5zQWlmc+V7AnBxjK503Z3CdV2tWnfxvGJ0KdAidE3fJnLt6TJy6fxKcMYPem5qHZpt8jLeaXJCImoGTx5r4lWabxJjRmxac9ZucnwScN6MPnLSmEpyQqhCc'), c => c.charCodeAt(0)).buffer), v => v / 65535);
  const drawPhoto = shape(grid(1, 1), grid(1, 1), 1, 1), drawMark = shape(grid(24, 20), print, 24, 20);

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

  // ----- The light and the photo follow the pointer a little -----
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
  const skip = () => { if (intro) { intro = false; endIntro(); } };
  if (intro) {
    hero.querySelector('.skip-intro').addEventListener('click', skip);
    ['wheel', 'touchmove', 'keydown'].forEach(ev => addEventListener(ev, skip, { passive: true, once: true }));
  }
  const ease = (t, a, b) => { const k = Math.min(Math.max((t - a) / (b - a), 0), 1); return k * k * k * (k * (k * 6 - 15) + 10); };
  const mix = (a, b, k) => a + (b - a) * k;
  const LOGO = [.4945, .4649 / 1.111]; // middle of the print in the photo

  const frame = now => {
    if (!seen || document.hidden) { running = false; return; }
    const dpr = Math.min(devicePixelRatio, 2), W = canvas.clientWidth, H = canvas.clientHeight;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const s = stage.getBoundingClientRect(), b = spot.getBoundingClientRect(), full = b.width;
    const home = [b.left + b.width * LOGO[0] - s.left - W / 2, H / 2 - (b.top + b.height * LOGO[1] - s.top)]; // where the print ends up
    let scale = full, x = home[0], y = home[1], lay = 1, lit = 1, print = 0, dim = 1;
    if (intro) {
      began ||= now;
      const t = (now - began) / 1000;
      const out = ease(t, 1.5, 3.6), move = ease(t, 3.1, 4.6);
      const close = Math.min(W * .62, H * .78) / .3538;
      scale = Math.exp(mix(Math.log(close * mix(.9, 1.04, ease(t, 0, 1.9))), Math.log(full), out));
      x = home[0] * move;
      y = home[1] * move;
      print = ease(t, .1, .9);
      lay = ease(t, .7, 1.45); // the flat logo takes the shape of the print, so the two match when the photo appears
      lit = ease(t, 1.4, 3.1);
      dim = ease(t, 3.1, 4.7);
      if (t > 3.95) endIntro();
      if (t > 4.7) { intro = false; touched = -9999; }
    } else {
      const idle = now - touched > 2500;
      lampX += ((idle ? Math.sin(now / 3700) * .3 : aimX) - lampX) * .04;
      lampY += ((idle ? 0 : aimY) - lampY) * .04;
      x -= lampX * 7;
      y -= lampY * 7;
    }
    [[photo, drawPhoto], [mark, drawMark]].forEach(([p, draw]) => {
      gl.useProgram(p.program);
      gl.uniform2f(p.at.size, W, H);
      gl.uniform2f(p.at.pixels, w, h);
      gl.uniform2f(p.at.at, x, y);
      gl.uniform2f(p.at.lamp, lampX, lampY);
      gl.uniform1f(p.at.scale, scale);
      gl.uniform1f(p.at.lay, lay);
      gl.uniform1f(p.at.lit, lit);
      gl.uniform1f(p.at.print, print);
      gl.uniform1f(p.at.dim, dim);
      gl.uniform1f(p.at.time, now / 1000 % 60);
      if (p === photo || print) draw();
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
