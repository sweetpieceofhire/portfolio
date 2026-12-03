for (const button of document.querySelectorAll('[data-resume-copy]')) {
  const toolbar = button.closest('.resume-toolbar');
  const status = toolbar.querySelector('.resume-copy-status');
  let dismiss;

  button.addEventListener('click', async () => {
    const url = new URL('/portfolio/resume/', location.origin).href;
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.className = 'resume-copy-field';
      field.value = url;
      field.readOnly = true;
      toolbar.append(field);
      field.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        field.remove();
        button.focus({ preventScroll: true });
      }
    }

    clearTimeout(dismiss);
    status.textContent = copied ? 'Ссылка скопирована' : 'Не удалось скопировать ссылку';
    dismiss = setTimeout(() => { status.textContent = ''; }, 2200);
  });
}

for (const control of document.querySelectorAll('[data-resume-hh]')) {
  const button = control.querySelector('button');
  const list = control.querySelector('ul');
  const item = control.querySelector('template');
  const setOpen = (open) => {
    list.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  const update = (links) => {
    if (!Array.isArray(links)) return;
    setOpen(false);
    list.replaceChildren(...links.map(({ title, url }) => {
      const row = item.content.cloneNode(true);
      const link = row.querySelector('a');
      link.href = url;
      link.querySelector('span').textContent = title;
      return row;
    }));
    control.hidden = links.length === 0;
  };

  button.addEventListener('click', () => setOpen(list.hidden));
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setOpen(true);
    list.querySelector('a')?.focus();
  });
  control.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || list.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    button.focus();
  });
  control.addEventListener('focusout', (event) => {
    if (!control.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (!control.contains(event.target)) setOpen(false);
  });
  list.addEventListener('click', (event) => {
    if (!event.target.closest('a')) return;
    setOpen(false);
    button.focus();
  });
  if (document.body.classList.contains('resume-page')) {
    fetch('/portfolio/content.json', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) update(data.hhLinks); })
      .catch(() => {});
  } else {
    document.addEventListener('resume:hh-links', (event) => update(event.detail));
  }
}
