// Home "Let's Talk" popup: opens a choice of Gmail or WhatsApp.
(() => {
  const dlg = document.getElementById('talk');
  if (!dlg || typeof dlg.showModal !== 'function') return; // no dialog support: buttons keep linking to /contact
  let last = null;
  const open = (e) => {
    e.preventDefault();
    last = e.currentTarget;
    dlg.showModal();
    document.documentElement.classList.add('talk-lock');
  };
  const close = () => dlg.close();
  document.querySelectorAll('[data-talk]').forEach((b) => b.addEventListener('click', open));
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('talk-lock');
    if (last) last.focus();
  });
  dlg.querySelector('.talk__x').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (!e.target.closest('.talk__card')) close(); });
  dlg.querySelectorAll('.talk__o').forEach((a) => a.addEventListener('click', () => setTimeout(close, 150)));
  const cp = dlg.querySelector('[data-copy]');
  if (cp) cp.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(cp.dataset.copy); cp.textContent = 'Copied'; }
    catch (_) { cp.textContent = cp.dataset.copy; }
    setTimeout(() => { cp.textContent = 'Copy email'; }, 2000);
  });
})();
