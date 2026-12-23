/* Sidebar desktop: buka/ciutkan, pilihan disimpan di browser */
(() => {
  const layout = document.querySelector('.spotify-layout');
  const button = document.getElementById('btn-sidebar-toggle');
  if (!layout || !button) return;

  const KEY = 'mirave_sidebar_collapsed';
  const apply = (collapsed) => {
    layout.classList.toggle('sidebar-collapsed', collapsed);
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', collapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar');
    // Nama menu muncul sebagai tooltip saat hanya ikon yang tampil
    document.querySelectorAll('.sidebar .nav-item').forEach((item) => {
      if (collapsed) item.title = item.textContent.trim();
      else item.removeAttribute('title');
    });
  };

  let saved = false;
  try { saved = localStorage.getItem(KEY) === '1'; } catch {}
  apply(saved);

  button.addEventListener('click', () => {
    const collapsed = !layout.classList.contains('sidebar-collapsed');
    apply(collapsed);
    try { localStorage.setItem(KEY, collapsed ? '1' : '0'); } catch {}
  });
})();

/* PC: karena bar atas disembunyikan, menu Cari dan tombol "/" langsung membuka & memfokuskannya */
(() => {
  const desktop = window.matchMedia('(min-width: 769px)');
  const openSearch = () => {
    window.ui?.switchView('search');
    setTimeout(() => document.getElementById('global-search-input')?.focus(), 60);
  };
  document.querySelector('.sidebar .nav-item[data-view="search"]')?.addEventListener('click', () => {
    if (desktop.matches) requestAnimationFrame(openSearch);
  });
  window.addEventListener('keydown', (e) => {
    if (!desktop.matches || e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openSearch();
  }, true);
})();
