/**
 * AURA - Main Application Bootstrap
 * Event listeners, keyboard shortcuts, PWA registration, and initial trending feed
 */

document.addEventListener('DOMContentLoaded', () => {
  console.log('Mirave Music Initializing...');

  // 1. Service Worker & PWA Installer initialized via js/pwa.js

  // 2. Bind Core Player Buttons
  bindPlaybackButtons();

  // 3. Bind Keyboard Shortcuts (Desktop)
  bindKeyboardShortcuts();

  // 4. Initial Render of Sidebar Playlists & Restore Last Session/View
  if (window.ui) {
    window.ui.updateSidebarPlaylists();
    try {
      const savedView = localStorage.getItem('mirave_last_view');
      if (savedView && savedView !== 'home' && document.getElementById(`view-${savedView}`)) {
        window.ui.switchView(savedView, false);
      }
    } catch {}
  }
  if (window.player?.restoreLastSession) {
    window.player.restoreLastSession();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      window.player?.saveSessionState?.();
    }
  });

  // 5. Set time-aware Home greeting & load Personalized Mix + Global Trending
  const greetingEl = document.getElementById('home-greeting-title');
  if (greetingEl) {
    const h = new Date().getHours();
    const isEn = window.i18n?.getLang?.() === 'en';
    greetingEl.textContent = isEn
      ? (h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening')
      : (h < 11 ? 'Selamat Pagi' : h < 15 ? 'Selamat Siang' : h < 18 ? 'Selamat Sore' : 'Selamat Malam');
  }
  loadForYouAlbum();
  loadTrendingData();

  document.getElementById('btn-refresh-home')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.classList.add('spinning');
    await Promise.all([loadTrendingData(true), loadForYouAlbum()]);
    btn.classList.remove('spinning');
    window.ui?.showToast('Beranda diperbarui dengan lagu trending terbaru!');
  });

  // 6. Smooth 60fps Scroll Reveal (PC, Web & Mobile/APK)
  initScrollReveal();

  // 7. Auto-update notification (all platforms except Vercel web)
  setTimeout(checkAppUpdate, 3000);
});

function initScrollReveal() {
  const scroller = document.getElementById('main-container');
  if (!scroller || !('IntersectionObserver' in window)) return;

  const REVEAL_SELECTOR = [
    '.shelf-section',
    '.for-you-album-card',
    '.genre-card',
    '.chart-row',
    '.track-row',
    '.playlist-card',
    '.library-stats-bar'
  ].join(', ');

  const revealedSet = new WeakSet();
  const observedSet = new WeakSet();

  const revealEl = (el, delayMs = 0) => {
    if (revealedSet.has(el)) return;
    revealedSet.add(el);
    if (delayMs > 0) {
      el.style.transitionDelay = `${delayMs}ms`;
      setTimeout(() => {
        el.style.transitionDelay = '';
      }, delayMs + 520);
    }
    requestAnimationFrame(() => el.classList.add('revealed'));
  };

  const observer = new IntersectionObserver(
    (entries) => {
      let visibleIdx = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        observer.unobserve(el);
        revealEl(el, Math.min(visibleIdx * 30, 180));
        visibleIdx++;
      }
    },
    {
      root: scroller,
      threshold: 0.01,
      rootMargin: '80px 0px 80px 0px'
    }
  );

  const registerElements = (rootNode = scroller) => {
    const cRect = scroller.getBoundingClientRect();
    const nodes = rootNode.querySelectorAll
      ? rootNode.querySelectorAll(REVEAL_SELECTOR)
      : [];
    let batchIdx = 0;
    nodes.forEach((el) => {
      if (observedSet.has(el) || el.closest('.right-drawer') || el.closest('.modal-backdrop')) return;
      observedSet.add(el);
      const rect = el.getBoundingClientRect();
      const inActiveView = el.offsetParent !== null;
      const alreadyVisible = inActiveView && rect.top < cRect.bottom + 120 && rect.bottom > cRect.top - 120;
      el.classList.add('mirave-reveal');
      if (alreadyVisible) {
        revealEl(el, Math.min(batchIdx * 24, 144));
        batchIdx++;
      } else {
        observer.observe(el);
      }
    });
  };

  // Reveal fallback on scroll so fast scrolling never leaves any card hidden
  let scrollTimer = null;
  scroller.addEventListener('scroll', () => {
    if (scrollTimer) return;
    scrollTimer = setTimeout(() => {
      scrollTimer = null;
      const cRect = scroller.getBoundingClientRect();
      scroller.querySelectorAll('.mirave-reveal:not(.revealed)').forEach((el) => {
        if (el.offsetParent === null) return;
        const r = el.getBoundingClientRect();
        if (r.top < cRect.bottom + 140 && r.bottom > cRect.top - 140) {
          observer.unobserve(el);
          revealEl(el, 0);
        }
      });
    }, 80);
  }, { passive: true });

  registerElements(scroller);

  // Observe dynamically rendered shelves, search results, playlists & artist tracks
  let mutTimer = null;
  const mut = new MutationObserver(() => {
    if (mutTimer) return;
    mutTimer = setTimeout(() => {
      mutTimer = null;
      registerElements(scroller);
    }, 60);
  });
  mut.observe(scroller, { childList: true, subtree: true });

  // Also ensure elements inside newly switched tabs animate in cleanly
  window.triggerScrollReveal = () => {
    setTimeout(() => {
      registerElements(scroller);
      const cRect = scroller.getBoundingClientRect();
      scroller.querySelectorAll('.mirave-reveal:not(.revealed)').forEach((el) => {
        if (el.offsetParent === null) return;
        const r = el.getBoundingClientRect();
        if (r.top < cRect.bottom + 140 && r.bottom > cRect.top - 140) {
          observer.unobserve(el);
          revealEl(el, 0);
        }
      });
    }, 50);
  };
}

function bindPlaybackButtons() {
  const p = window.player;
  if (!p) return;

  // Play / Pause toggles
  document.getElementById('btn-play-pause')?.addEventListener('click', () => p.togglePlayPause());
  document.getElementById('mini-play-pause')?.addEventListener('click', (e) => {
    e.stopPropagation();
    p.togglePlayPause();
  });
  document.getElementById('fs-play-pause')?.addEventListener('click', () => p.togglePlayPause());

  // Next buttons
  document.getElementById('btn-next')?.addEventListener('click', (e) => {
    e.stopPropagation();
    p.playNext();
  });
  document.getElementById('mini-next')?.addEventListener('click', (e) => {
    e.stopPropagation();
    e.preventDefault();
    p.playNext();
  });
  document.getElementById('fs-next-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    p.playNext();
  });

  // Prev buttons
  document.getElementById('btn-prev')?.addEventListener('click', () => p.playPrev());
  document.getElementById('fs-prev-btn')?.addEventListener('click', () => p.playPrev());

  // Shuffle & Repeat
  document.getElementById('btn-shuffle')?.addEventListener('click', () => p.toggleShuffle());
  document.getElementById('fs-shuffle-btn')?.addEventListener('click', () => p.toggleShuffle());
  document.getElementById('btn-repeat')?.addEventListener('click', () => p.cycleRepeat());
  document.getElementById('fs-repeat-btn')?.addEventListener('click', () => p.cycleRepeat());

  // Like buttons
  const handleLikeCurrent = (e) => {
    if (e) e.stopPropagation();
    if (!p.currentSong) return;
    const liked = window.library.toggleLike(p.currentSong);
    if (window.ui) {
      window.ui.syncLikeState(p.currentSong.id);
      window.ui.showToast(liked ? 'Ditambahkan ke Lagu yang Disukai' : 'Dihapus dari Lagu yang Disukai');
      if (window.ui.activePlaylistId === 'liked' && document.getElementById('view-playlist-detail')?.classList.contains('active')) {
        window.ui.openLikedView();
      }
    }
  };

  document.getElementById('player-like-btn')?.addEventListener('click', handleLikeCurrent);
  document.getElementById('mini-like-btn')?.addEventListener('click', handleLikeCurrent);
  document.getElementById('fs-like-btn')?.addEventListener('click', handleLikeCurrent);

  // Mute & Volume Bar
  document.getElementById('btn-mute')?.addEventListener('click', () => p.toggleMute());

  const volContainer = document.getElementById('volume-bar-container');
  if (volContainer) {
    let isDraggingVol = false;
    const updateVol = (e) => {
      const rect = volContainer.getBoundingClientRect();
      if (!rect.width) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      p.setVolume(pos);
    };

    volContainer.addEventListener('mousedown', (e) => {
      isDraggingVol = true;
      updateVol(e);
    });
    window.addEventListener('mousemove', (e) => {
      if (isDraggingVol) updateVol(e);
    });
    window.addEventListener('mouseup', () => {
      isDraggingVol = false;
    });
    volContainer.addEventListener('touchstart', (e) => {
      isDraggingVol = true;
      updateVol(e);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (isDraggingVol) updateVol(e);
    }, { passive: true });
    window.addEventListener('touchend', () => {
      isDraggingVol = false;
    });
  }
}

function bindKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    // Avoid triggering shortcuts while typing in search, select, or modal inputs
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

    const p = window.player;
    if (!p) return;

    if (e.key === '/') {
      e.preventDefault();
      document.getElementById('global-search-input')?.focus();
      return;
    }

    if (e.key === '?') {
      e.preventDefault();
      document.getElementById('btn-topbar-theme')?.click();
      return;
    }

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        p.togglePlayPause();
        break;
      case 'ArrowRight':
        if (e.shiftKey) {
          p.seek(p.audio.currentTime + 5);
        } else {
          p.playNext();
        }
        break;
      case 'ArrowLeft':
        if (e.shiftKey) {
          p.seek(p.audio.currentTime - 5);
        } else {
          p.playPrev();
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        p.setVolume(Math.min(1, p.volume + 0.05));
        break;
      case 'ArrowDown':
        e.preventDefault();
        p.setVolume(Math.max(0, p.volume - 0.05));
        break;
      case 'KeyM':
        p.toggleMute();
        break;
      case 'KeyL':
        document.getElementById('player-like-btn')?.click();
        break;
      case 'KeyS':
        p.toggleShuffle();
        break;
      case 'KeyR':
        p.cycleRepeat();
        break;
      case 'KeyF':
        document.getElementById('btn-zoom-apple-music')?.click();
        break;
    }
  });
}

let lastHomeRefreshAt = 0;

// Simpan beranda terakhir supaya langsung tampil saat aplikasi dibuka, lalu diperbarui diam-diam
const HOME_CACHE = 'mirave_home_cache_v1';
const FORYOU_CACHE = 'mirave_foryou_cache_v1';
const readCache = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const writeCache = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

async function loadTrendingData(forceRefresh = false) {
  const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
  const url = `${apiBase}/api/trending${forceRefresh ? '?refresh=1' : ''}`;
  const cached = readCache(HOME_CACHE);
  const showedCache = Boolean(!forceRefresh && cached?.sections && window.ui);
  if (showedCache) window.ui.renderHomeShelves(cached);

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      lastHomeRefreshAt = Date.now();
      const unchanged = showedCache && JSON.stringify(data.sections) === JSON.stringify(cached.sections);
      if (window.ui && !unchanged) {
        window.ui.renderHomeShelves(data);
      }
      writeCache(HOME_CACHE, data);
      return;
    } catch (err) {
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      console.warn('Failed to load initial trending:', err);
      if (showedCache) return;
      const container = document.getElementById('home-shelves-container');
      if (container) {
        container.innerHTML = `
          <div class="empty-text" style="display:flex;flex-direction:column;align-items:center;gap:12px;">
            <span>Gagal memuat rekomendasi musik. Periksa koneksi internet Anda.</span>
            <button type="button" id="btn-retry-trending" class="chip active" style="cursor:pointer;">Coba Lagi</button>
          </div>
        `;
        document.getElementById('btn-retry-trending')?.addEventListener('click', () => loadTrendingData(true));
      }
    }
  }
}

async function loadForYouAlbum() {
  const cached = readCache(FORYOU_CACHE);
  if (cached && window.ui) window.ui.renderForYouAlbum(cached);
  const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const profile = window.library ? window.library.getTasteProfile() : { artists: [], genres: [], excludeIds: [] };
      const res = await fetch(`${apiBase}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
        signal: AbortSignal.timeout(12000)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data?.album && window.ui) {
        window.ui.renderForYouAlbum(data.album);
        writeCache(FORYOU_CACHE, data.album);
      }
      return;
    } catch (err) {
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 900));
        continue;
      }
      console.warn('Failed to load personalized recommendations:', err);
    }
  }
}

window.refreshForYouAlbum = loadForYouAlbum;
window.refreshHomeNow = async () => {
  await Promise.all([loadTrendingData(true), loadForYouAlbum()]);
};
window.refreshHomeIfStale = () => {
  const now = Date.now();
  if (now - lastHomeRefreshAt > 3 * 60 * 1000) {
    loadTrendingData(true);
    loadForYouAlbum();
  }
};

function parseSemver(verStr) {
  const clean = String(verStr || '').trim().replace(/^v/i, '').split(/[-+]/)[0];
  if (!/^\d+(?:\.\d+){0,2}$/.test(clean)) return null;
  const parts = clean.split('.').map(n => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  return parts;
}

function compareSemver(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return 1;
    if (a[i] < b[i]) return -1;
  }
  return 0;
}

async function checkAppUpdate() {
  try {
    const isCapacitor = Boolean(window.Capacitor?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
    const isVercelWeb = !isCapacitor && window.location.hostname.endsWith('.vercel.app');
    if (isVercelWeb) return;

    const localVer = parseSemver(window.MIRAVE_VERSION || '3.0.0');
    if (!localVer) return;

    const res = await fetch('https://api.github.com/repos/arknmirzy/Mirave-music/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return;
    const rel = await res.json();
    const tag = String(rel?.tag_name || '').trim();
    const remoteVer = parseSemver(tag);
    if (!remoteVer) return;

    // Ignore date-based tags (e.g. v2027.x) when comparing against standard semver
    if (remoteVer[0] >= 2000 && localVer[0] < 2000) return;
    if (compareSemver(remoteVer, localVer) <= 0) return;
    if (sessionStorage.getItem('mirave_update_dismissed') === tag) return;

    const isAndroid = isCapacitor || /android/i.test(navigator.userAgent);
    const isWindows = /windows/i.test(navigator.userAgent);
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    let downloadUrl = rel.html_url || 'https://github.com/arknmirzy/Mirave-music/releases/latest';
    if (isAndroid) {
      const apk = assets.find(a => /\.apk$/i.test(a.name || ''));
      if (apk?.browser_download_url) downloadUrl = apk.browser_download_url;
    } else if (isWindows) {
      const exe = assets.find(a => /setup\.exe$/i.test(a.name || '')) || assets.find(a => /\.exe$/i.test(a.name || ''));
      if (exe?.browser_download_url) downloadUrl = exe.browser_download_url;
    }

    showUpdateBanner(tag, downloadUrl);
  } catch {
    // Silent fail when offline or rate-limited
  }
}

function showUpdateBanner(tag, downloadUrl) {
  if (document.getElementById('mirave-update-banner')) return;
  const isEn = window.i18n?.getLang?.() === 'en';
  const banner = document.createElement('div');
  banner.id = 'mirave-update-banner';
  banner.className = 'mirave-update-banner';

  const info = document.createElement('div');
  info.className = 'mirave-update-info';

  const title = document.createElement('strong');
  title.textContent = isEn ? `Update Available (${tag})` : `Pembaruan Tersedia (${tag})`;

  const desc = document.createElement('span');
  desc.textContent = isEn
    ? 'A newer version of Mirave Music is ready.'
    : 'Versi terbaru Mirave Music sudah tersedia.';

  info.append(title, desc);

  const actions = document.createElement('div');
  actions.className = 'mirave-update-actions';

  const btnUpdate = document.createElement('a');
  btnUpdate.className = 'mirave-update-btn primary';
  btnUpdate.href = downloadUrl;
  btnUpdate.target = '_blank';
  btnUpdate.rel = 'noopener noreferrer';
  btnUpdate.textContent = isEn ? 'Download' : 'Unduh';

  const btnLater = document.createElement('button');
  btnLater.type = 'button';
  btnLater.className = 'mirave-update-btn';
  btnLater.textContent = isEn ? 'Later' : 'Nanti';
  btnLater.addEventListener('click', () => {
    sessionStorage.setItem('mirave_update_dismissed', tag);
    banner.remove();
  });

  actions.append(btnUpdate, btnLater);
  banner.append(info, actions);
  document.body.appendChild(banner);
}
