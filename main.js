// Everything here keys off one choice: which kind of client is visiting.
// data-client="production | residential | commercial" (plus "all" in the services list).
const form = document.getElementById('quote-form');
const rows = document.getElementById('rows');
const pick = document.querySelector('.pick');
const filter = document.querySelector('.filter');
const press = (group, key) => group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.client === key));

function setHero(key) {
  press(pick, key);
  document.querySelectorAll('[data-photo]').forEach(i => i.classList.toggle('on', i.dataset.photo === key));
}

function setRows(key) {
  press(filter, key);
  [...rows.children].forEach(li => { li.hidden = key !== 'all' && !li.dataset.for.split(' ').includes(key); });
  rows.classList.remove('changed');
  void rows.offsetWidth; // restart the fade
  rows.classList.add('changed');
}

function setForm(key) {
  form.querySelector(`[data-key="${key}"]`).checked = true;
  document.getElementById('show-field').hidden = key !== 'production';
  form.querySelectorAll('.chips label').forEach(l => {
    const box = l.querySelector('input');
    l.hidden = !l.dataset.for.split(' ').includes(key) && !box.checked;
  });
}

pick.hidden = filter.hidden = false;
pick.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) { setHero(b.dataset.client); setRows(b.dataset.client); setForm(b.dataset.client); }
});
filter.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  setRows(b.dataset.client);
  if (b.dataset.client !== 'all') { setHero(b.dataset.client); setForm(b.dataset.client); }
});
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

form.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(form);
  const get = k => (f.get(k) || '').trim();
  const services = f.getAll('Services').join(', ') || 'Not sure yet';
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
