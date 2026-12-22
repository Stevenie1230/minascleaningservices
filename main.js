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

// ---------- Production / Private tabs ----------
(() => {
  const list = document.querySelector('.tabs');
  const tabs = [...list.querySelectorAll('[role=tab]')];
  list.hidden = false;

  function show(name) {
    tabs.forEach(t => {
      const on = t.id === `tab-${name}`;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.getAttribute('aria-controls')));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const next = tabs[(i + 1) % tabs.length];
      show(next.getAttribute('aria-controls'));
      next.focus();
    });
  });
  document.querySelectorAll('[data-show]').forEach(a => a.addEventListener('click', () => show(a.dataset.show)));

  // Links straight to #production or #private open the right tab.
  const fromHash = () => {
    const id = location.hash.slice(1);
    if (id === 'production' || id === 'private') {
      show(id);
      document.getElementById('services').scrollIntoView();
    }
  };
  show('production');
  fromHash();
  addEventListener('hashchange', fromHash);
})();
