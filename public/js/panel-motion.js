/* Kilau kaca mengikuti kursor (tema liquid glass, PC) */
(() => {
  if (!window.matchMedia('(hover: hover) and (min-width: 769px)').matches) return;
  document.querySelectorAll('.sidebar, .player-bar, .right-drawer').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (!document.body.classList.contains('theme-liquid-glass')) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  });
})();

/* Selama panel kiri/kanan bergerak, efek berat dijeda supaya gerakannya tidak patah */
(() => {
  const layout = document.querySelector('.spotify-layout');
  if (!layout) return;
  const state = () => ['sidebar-collapsed', 'drawer-open'].map((c) => layout.classList.contains(c)).join();
  let last = state();
  let timer = null;
  new MutationObserver(() => {
    const now = state();
    if (now === last) return;
    last = now;
    document.body.classList.add('panel-animating');
    clearTimeout(timer);
    timer = setTimeout(() => document.body.classList.remove('panel-animating'), 620);
  }).observe(layout, { attributes: true, attributeFilter: ['class'] });
})();
