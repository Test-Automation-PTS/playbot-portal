'use strict';
document.getElementById('version')?.addEventListener('change', event => {
  const target = new URL(event.target.value, location.href);
  if (!event.target.hasAttribute('data-clear-hash')) target.hash = location.hash;
  location.assign(target.href);
});
document.getElementById('print')?.addEventListener('click', () => window.print());

const menu = document.getElementById('toggle');
if (menu) {
  const setOpen = open => menu.setAttribute('aria-expanded', String(open));
  menu.hidden = false;
  document.getElementById('navigation').addEventListener('click', () => setOpen(false));
  menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menu.focus();
    }
  });
}
