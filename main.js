// ---------- Quote form: writes an email for the visitor to send ----------
(() => {
  const EMAIL = 'minascleaningservices19@gmail.com';
  const form = document.getElementById('quote-form');
  const after = document.getElementById('after');
  const text = document.getElementById('after-text');
  const copy = document.getElementById('copy');

  // "Request a quote" links next to a service choose that service in the form.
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

// ---------- Service filter: all, production or private ----------
(() => {
  const bar = document.querySelector('.filter');
  const buttons = [...bar.querySelectorAll('button')];
  const list = document.getElementById('rows');
  bar.hidden = false;

  function show(name) {
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === name));
    [...list.children].forEach(li => {
      li.hidden = name !== 'all' && !li.dataset.for.split(' ').includes(name);
    });
    list.classList.remove('changed');
    void list.offsetWidth; // restart the fade
    list.classList.add('changed');
  }
  buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.filter)));
  // The two photos at the top open the list already filtered.
  document.querySelectorAll('[data-show]').forEach(a => a.addEventListener('click', () => show(a.dataset.show)));
})();
