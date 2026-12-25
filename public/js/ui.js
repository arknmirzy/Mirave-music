/**
 * SPOTIFREE - UI Controller
 * Views navigation, rendering components, modals, toasts, and mobile interactions
 */

window.API_BASE = (window.location.protocol === 'file:' || (window.location.port !== '3000' && window.location.port !== ''))
  ? 'http://localhost:3000'
  : '';

window.miraveImgFallback = function(img) {
  if (!img || img.dataset.fbDone === '1') return;
  const fallback = 'icons/cover-placeholder.svg?v=4.4.0';
  const curSrc = img.getAttribute('src') || '';
  const origSrc = img.dataset.origSrc || curSrc;
  if (!img.dataset.origSrc && curSrc && !curSrc.includes('cover-placeholder')) {
    img.dataset.origSrc = curSrc;
  }

  const step = Number(img.dataset.fbStep || '0');
  if (step === 0) {
    if (/\/(maxresdefault|sddefault)\.jpg/i.test(curSrc)) {
      img.dataset.fbStep = '1';
      img.src = curSrc.replace(/\/(maxresdefault|sddefault)\.jpg/i, '/hqdefault.jpg');
      return;
    }
    if (curSrc.includes('-t500x500.')) {
      img.dataset.fbStep = '1';
      img.src = curSrc.replace('-t500x500.', '-large.');
      return;
    }
  }

  if (step < 2 && /^https:\/\//i.test(origSrc) && !curSrc.includes('/api/image-proxy')) {
    img.dataset.fbStep = '2';
    img.src = `${window.API_BASE || ''}/api/image-proxy?url=${encodeURIComponent(origSrc)}`;
    return;
  }

  img.dataset.fbDone = '1';
  img.onerror = null;
  img.src = fallback;
};

class UIManager {
  constructor() {
    this.currentView = 'home';
    this.viewHistory = ['home'];
    this.historyPos = 0;
    this.activePlaylistId = null;
    this.homePrimaryQueue = [];
    this.detailBaseSongs = [];
    this.detailInCustomPlaylist = false;
    this.detailPlaylistId = null;

    this.initNavigation();
    this.initDrawers();
    this.initMobileModals();
    this.initModals();
    this.initScrollTopbar();
    this.initBackHandler();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.initTheme());
    } else if (window.library) {
      this.initTheme();
    } else {
      document.addEventListener('DOMContentLoaded', () => this.initTheme());
    }
  }

  initScrollTopbar() {
    const topbar = document.getElementById('topbar');
    const scroller = document.getElementById('main-container');
    if (!topbar) return;
    topbar.classList.remove('topbar-hidden');
    if (!scroller) return;

    // Desktop: bar pencarian sembunyi saat scroll ke bawah, muncul lagi saat ke atas
    const desktop = window.matchMedia('(min-width: 769px)');
    let lastTop = 0;
    let ticking = false;
    scroller.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const curTop = scroller.scrollTop;
        const searchFocused = document.activeElement?.id === 'global-search-input';
        if (!desktop.matches || curTop <= 24 || searchFocused) {
          topbar.classList.remove('topbar-hidden');
        } else if (curTop > lastTop + 8) {
          topbar.classList.add('topbar-hidden');
        } else if (curTop < lastTop - 6) {
          topbar.classList.remove('topbar-hidden');
        }
        lastTop = Math.max(0, curTop);
        ticking = false;
      });
    }, { passive: true });
  }

  // --- Theme Management (Default / OLED / Glass / Material / Komik / Custom) ---
  initTheme() {
    const savedTheme = window.library?.getSettings()?.theme || 'default';
    this.initCustomThemeStudio();
    this.applyTheme(savedTheme, false);
    if (window.i18n) {
      window.i18n.applyLanguage();
    }
  }

  getActiveTheme() {
    const classes = ['oled-black', 'liquid-glass', 'material', 'comic', 'custom'];
    for (const c of classes) {
      if (document.body.classList.contains(`theme-${c}`)) return c;
    }
    return 'default';
  }

  isMobileDevice() {
    const uaMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || '');
    const isCap = Boolean(window.Capacitor?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
    const narrowTouch = window.innerWidth <= 768 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    return uaMobile || isCap || narrowTouch;
  }

  applyTheme(theme, save = true) {
    const validThemes = ['default', 'oled-black', 'liquid-glass', 'glassmorphism', 'material', 'comic', 'custom'];
    let target = validThemes.includes(theme) ? theme : 'default';
    if (target === 'custom' && this.isMobileDevice()) {
      target = 'liquid-glass';
      if (save) {
        this.showToast('Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.', 'info');
      }
    }

    if (save) {
      document.body.classList.add('theme-transitioning');
      clearTimeout(this._themeTransTimer);
      this._themeTransTimer = setTimeout(() => {
        document.body.classList.remove('theme-transitioning');
      }, 720);
    }

    document.body.classList.toggle('theme-oled-black', target === 'oled-black');
    document.body.classList.toggle('theme-liquid-glass', target === 'liquid-glass');
    document.body.classList.toggle('theme-glassmorphism', target === 'glassmorphism');
    document.body.classList.toggle('theme-material', target === 'material');
    document.body.classList.toggle('theme-comic', target === 'comic');
    document.body.classList.toggle('theme-custom', target === 'custom');

    const cwVideo = document.getElementById('custom-wallpaper-video');
    if (cwVideo) {
      if (target === 'custom' && cwVideo.src) {
        cwVideo.play().catch(() => {});
      } else {
        cwVideo.pause();
      }
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const metaColors = {
        default: '#000000',
        'oled-black': '#000000',
        'liquid-glass': '#07080d',
        glassmorphism: '#0f172a',
        material: '#141218',
        comic: '#FFFDF5',
        custom: '#07080d'
      };
      metaTheme.setAttribute('content', metaColors[target] || '#000000');
    }

    document.querySelectorAll('.fx-theme-opt, .theme-preview-card').forEach(opt => {
      opt.classList.toggle('active', opt.dataset.themeOpt === target);
    });

    if (window.player?.currentSong?.thumbnail) {
      window.player.updateAmbientAlbumTheme(window.player.currentSong.thumbnail);
    }

    if (save && window.library) {
      window.library.updateSettings({ theme: target });
    }
  }

  toggleTheme() {
    const cur = this.getActiveTheme();
    const order = ['default', 'oled-black', 'liquid-glass', 'material', 'comic', 'custom'];
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.applyTheme(next, true);
    const names = {
      default: 'Tema Default aktif.',
      'oled-black': 'Tema True OLED aktif!',
      'liquid-glass': 'Tema Liquid Glass aktif!',
      material: 'Tema Material You aktif!',
      comic: 'Tema Komik Pop-Art aktif!',
      custom: 'Tema Custom Wallpaper aktif!'
    };
    this.showToast(names[next]);
  }

  // --- Views Navigation ---
  initNavigation() {
    // Desktop sidebar nav items
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const view = e.currentTarget.dataset.view;
        const alreadyHome = view === 'home' && this.currentView === 'home';
        this.navigateTo(view);
        if (alreadyHome && window.refreshHomeNow) {
          this.showToast(window.i18n?.tr ? window.i18n.tr('Memperbarui Beranda...', 'Refreshing Home...') : 'Memperbarui Beranda...', 'info');
          window.refreshHomeNow();
        }
      });
    });

    // Mobile bottom nav items
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const view = e.currentTarget.dataset.view;
        const alreadyHome = view === 'home' && this.currentView === 'home';
        this.navigateTo(view);
        if (alreadyHome && window.refreshHomeNow) {
          this.showToast(window.i18n?.tr ? window.i18n.tr('Memperbarui Beranda...', 'Refreshing Home...') : 'Memperbarui Beranda...', 'info');
          window.refreshHomeNow();
        }
      });
    });

    // Topbar back / forward buttons
    const backBtn = document.getElementById('btn-nav-back');
    const fwdBtn = document.getElementById('btn-nav-forward');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (this.historyPos > 0) {
          this.historyPos--;
          this.switchView(this.viewHistory[this.historyPos], false);
        }
      });
    }
    if (fwdBtn) {
      fwdBtn.addEventListener('click', () => {
        if (this.historyPos < this.viewHistory.length - 1) {
          this.historyPos++;
          this.switchView(this.viewHistory[this.historyPos], false);
        }
      });
    }

    // Genre Cards on Explore / Trending view
    document.querySelectorAll('.genre-card[data-query]').forEach(card => {
      card.addEventListener('click', async (e) => {
        const el = e.currentTarget;
        const q = el.dataset.query;
        const label = el.querySelector('h3')?.textContent || q;
        document.querySelectorAll('.genre-card').forEach(c => c.classList.remove('active'));
        el.classList.add('active');
        this._trendingCategorySelected = true;

        const titleEl = document.getElementById('category-results-title');
        const listEl = document.getElementById('category-tracklist');
        if (titleEl) titleEl.textContent = label;
        if (listEl) {
          listEl.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><span>Memuat lagu...</span></div>';
        }
        try {
          const engine = window.searchManager?.currentEngine || 'ytmusic';
          const res = await fetch(`${window.API_BASE || ''}/api/search?q=${encodeURIComponent(q)}&engine=${encodeURIComponent(engine)}`);
          const data = await res.json();
          const tracks = Array.isArray(data?.songs) ? data.songs.slice(0, 15) : [];
          this.renderTrendingCategoryTracks(tracks, label);
        } catch {
          if (listEl) listEl.innerHTML = '<p class="empty-text">Gagal memuat lagu kategori.</p>';
        }
      });
    });

    // Hero Play Popular button
    const heroPlay = document.getElementById('btn-hero-play-popular');
    if (heroPlay) {
      heroPlay.addEventListener('click', () => {
        if (this.homePrimaryQueue && this.homePrimaryQueue.length > 0 && window.player) {
          window.player.playSong(this.homePrimaryQueue[0], this.homePrimaryQueue);
        } else if (window.searchManager) {
          window.searchManager.searchQuery('top hits indonesia');
        }
      });
    }

    const heroExplore = document.getElementById('btn-hero-explore');
    if (heroExplore) {
      heroExplore.addEventListener('click', () => this.navigateTo('explore'));
    }

    // Open Liked songs card
    const cardOpenLiked = document.getElementById('card-open-liked');
    if (cardOpenLiked) {
      cardOpenLiked.addEventListener('click', (e) => {
        if (e.target.closest('#btn-play-liked-all')) return;
        this.openLikedView();
      });
    }
    const btnPlayLikedAll = document.getElementById('btn-play-liked-all');
    if (btnPlayLikedAll) {
      btnPlayLikedAll.addEventListener('click', () => {
        const liked = window.library.getLikedSongs();
        if (liked.length > 0 && window.player) {
          window.player.playSong(liked[0], liked);
        } else {
          this.showToast('Belum ada lagu yang disukai.');
        }
      });
    }

    // Playlist detail play all & shuffle
    const detailPlayAll = document.getElementById('btn-detail-play-all');
    if (detailPlayAll) {
      detailPlayAll.addEventListener('click', () => {
        let songs = [];
        if (this.activePlaylistId === 'liked') {
          songs = window.library.getLikedSongs();
        } else if (this.activePlaylistId) {
          const pl = window.library.getPlaylist(this.activePlaylistId);
          songs = pl?.songs || [];
        }
        if (songs.length > 0 && window.player) {
          window.player.playSong(songs[0], songs);
        }
      });
    }

    const detailShuffle = document.getElementById('btn-detail-shuffle');
    if (detailShuffle) {
      detailShuffle.addEventListener('click', () => {
        let songs = [];
        if (this.activePlaylistId === 'liked') {
          songs = window.library.getLikedSongs();
        } else if (this.activePlaylistId) {
          const pl = window.library.getPlaylist(this.activePlaylistId);
          songs = pl?.songs || [];
        }
        if (songs.length > 0 && window.player) {
          if (!window.player.isShuffle) {
            window.player.toggleShuffle();
          }
          const randomPick = songs[Math.floor(Math.random() * songs.length)];
          window.player.playSong(randomPick, songs);
        } else {
          this.showToast('Daftar lagu masih kosong.');
        }
      });
    }

    // Inline filter & sort for Playlist / Liked Detail View
    const filterInput = document.getElementById('playlist-filter-input');
    const sortSelect = document.getElementById('playlist-sort-select');
    if (filterInput) {
      filterInput.addEventListener('input', () => this.renderFilteredDetailTracks());
    }
    if (sortSelect) {
      sortSelect.addEventListener('change', () => this.renderFilteredDetailTracks());
    }
  }

  navigateTo(view) {
    if (view === 'liked') {
      this.openLikedView();
      return;
    }
    this.switchView(view, true);
  }

  switchView(viewId, pushHistory = true) {
    if (pushHistory && viewId !== this.currentView) {
      this.viewHistory = this.viewHistory.slice(0, this.historyPos + 1);
      this.viewHistory.push(viewId);
      this.historyPos = this.viewHistory.length - 1;
      this.pushBackState?.();
    }

    this.currentView = viewId;
    try {
      if (['home', 'explore', 'library', 'search'].includes(viewId)) {
        localStorage.setItem('mirave_last_view', viewId);
      }
    } catch {}

    // Hide all views, activate target
    document.querySelectorAll('.view-content').forEach(view => {
      view.classList.remove('active');
    });

    const target = document.getElementById(`view-${viewId}`);
    if (target) {
      target.classList.add('active');
    }

    // Sync Desktop Sidebar Active
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.view === viewId);
    });

    // Sync Mobile Bottom Nav Active
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.view === viewId);
    });

    // Scroll main container to top & reveal topbar
    const mainContainer = document.getElementById('main-container');
    if (mainContainer) mainContainer.scrollTop = 0;
    document.getElementById('topbar')?.classList.remove('topbar-hidden');

    // View specific updates
    if (viewId === 'explore' && !this._trendingCategorySelected && this.homePrimaryQueue?.length > 0) {
      const catList = document.getElementById('category-tracklist');
      if (catList && !catList.querySelector('.track-row')) {
        this.renderTrendingCategoryTracks(this.homePrimaryQueue.slice(0, 12), 'Lagu Populer Saat Ini');
      }
    }
    if (viewId === 'home') {
      if (window.refreshHomeIfStale) window.refreshHomeIfStale();
    } else if (viewId === 'library') {
      this.updateLibraryView();
    }
    window.triggerScrollReveal?.();
  }

  openLikedView() {
    this.activePlaylistId = 'liked';
    this.switchView('playlist-detail');

    const cover = document.getElementById('detail-cover');
    const title = document.getElementById('detail-title');
    const desc = document.getElementById('detail-desc');
    const count = document.getElementById('detail-track-count');
    const delBtn = document.getElementById('btn-detail-delete-playlist');
    const renameBtn = document.getElementById('btn-detail-rename-playlist');
    const changeCoverBtn = document.getElementById('btn-detail-change-cover');
    const resetCoverBtn = document.getElementById('btn-detail-reset-cover');
    const saveOfflineBtn = document.getElementById('btn-detail-save-offline');
    const importAudioBtn = document.getElementById('btn-detail-import-audio');
    const detailAudioInput = document.getElementById('detail-import-audio-input');
    const filterBar = document.getElementById('playlist-filter-bar');
    const filterInput = document.getElementById('playlist-filter-input');
    const sortSelect = document.getElementById('playlist-sort-select');
    const tracklist = document.getElementById('detail-tracklist');

    if (cover) {
      cover.classList.remove('editable-cover');
      cover.onclick = null;
      cover.innerHTML = `<svg viewBox="0 0 24 24" style="fill:#ffffff;"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    }
    if (title) title.textContent = 'Lagu yang Disukai';
    if (desc) desc.textContent = 'Koleksi seluruh lagu favorit Anda yang tersimpan di perangkat ini.';
    if (delBtn) delBtn.style.display = 'none';
    if (renameBtn) renameBtn.style.display = 'none';
    if (changeCoverBtn) changeCoverBtn.style.display = 'none';
    if (resetCoverBtn) resetCoverBtn.style.display = 'none';
    if (saveOfflineBtn) saveOfflineBtn.style.display = 'none';
    if (importAudioBtn) importAudioBtn.style.display = 'none';

    const songs = window.library.getLikedSongs();
    if (count) count.textContent = `${songs.length} lagu`;

    this.detailBaseSongs = [...songs];
    this.detailInCustomPlaylist = false;
    this.detailPlaylistId = null;
    if (filterInput) filterInput.value = '';
    if (sortSelect) sortSelect.value = 'default';
    if (filterBar) filterBar.style.display = songs.length > 0 ? 'flex' : 'none';

    if (tracklist) {
      if (songs.length === 0) {
        tracklist.innerHTML = `<p class="empty-text">Belum ada lagu yang disukai. Klik ikon hati pada lagu untuk menambahkannya ke sini!</p>`;
      } else {
        this.renderFilteredDetailTracks();
      }
    }
  }

  openPlaylistDetail(playlistId) {
    const pl = window.library.getPlaylist(playlistId);
    if (!pl) return;
    this.activePlaylistId = playlistId;
    this.switchView('playlist-detail');

    const cover = document.getElementById('detail-cover');
    const title = document.getElementById('detail-title');
    const desc = document.getElementById('detail-desc');
    const count = document.getElementById('detail-track-count');
    const delBtn = document.getElementById('btn-detail-delete-playlist');
    const renameBtn = document.getElementById('btn-detail-rename-playlist');
    const changeCoverBtn = document.getElementById('btn-detail-change-cover');
    const resetCoverBtn = document.getElementById('btn-detail-reset-cover');
    const saveOfflineBtn = document.getElementById('btn-detail-save-offline');
    const importAudioBtn = document.getElementById('btn-detail-import-audio');
    const detailAudioInput = document.getElementById('detail-import-audio-input');
    const coverInput = document.getElementById('playlist-cover-input');
    const filterBar = document.getElementById('playlist-filter-bar');
    const filterInput = document.getElementById('playlist-filter-input');
    const sortSelect = document.getElementById('playlist-sort-select');
    const tracklist = document.getElementById('detail-tracklist');

    const renderCover = (coverUrl) => {
      if (!cover) return;
      cover.classList.add('editable-cover');
      const safeCoverUrl = coverUrl ? this.escapeHtml(this.safeImgUrl(coverUrl)) : '';
      const imgOrIcon = safeCoverUrl
        ? `<img src="${safeCoverUrl}" alt="Playlist Cover" class="detail-cover-img">`
        : `<svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>`;
      cover.innerHTML = `${imgOrIcon}<div class="cover-edit-overlay"><svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg><span>Ubah Foto</span></div>`;
    };

    renderCover(pl.cover);
    if (title) title.textContent = pl.name;
    if (desc) desc.textContent = `Dibuat pada ${new Date(pl.createdAt).toLocaleDateString('id-ID')}`;
    if (count) count.textContent = `${pl.songs.length} lagu`;

    const triggerCoverPicker = () => {
      if (coverInput) {
        coverInput.value = '';
        coverInput.click();
      }
    };

    if (cover) cover.onclick = triggerCoverPicker;
    if (renameBtn) {
      renameBtn.style.display = 'flex';
      renameBtn.onclick = () => {
        const currentPl = window.library.getPlaylist(pl.id);
        const newName = prompt(window.i18n?.tr ? window.i18n.tr('Ubah nama playlist:', 'Rename playlist:') : 'Ubah nama playlist:', currentPl?.name || pl.name);
        if (newName && newName.trim() && newName.trim() !== currentPl?.name) {
          if (window.library.renamePlaylist(pl.id, newName)) {
            if (title) title.textContent = newName.trim();
            this.updateSidebarPlaylists();
            this.updateLibraryView();
            this.showToast(`Nama playlist diubah menjadi "${newName.trim()}".`, 'success');
          }
        }
      };
    }
    if (changeCoverBtn) {
      changeCoverBtn.style.display = 'flex';
      changeCoverBtn.onclick = triggerCoverPicker;
    }
    if (resetCoverBtn) {
      resetCoverBtn.style.display = pl.cover ? 'flex' : 'none';
      resetCoverBtn.onclick = () => {
        window.library.updatePlaylistCover(pl.id, null);
        renderCover(null);
        resetCoverBtn.style.display = 'none';
        this.updateSidebarPlaylists();
        this.updateLibraryView();
        this.showToast('Foto playlist direset ke default.');
      };
    }

    if (coverInput) {
      coverInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const dataUrl = await this.compressPlaylistImage(file, 512);
          window.library.updatePlaylistCover(pl.id, dataUrl);
          renderCover(dataUrl);
          if (resetCoverBtn) resetCoverBtn.style.display = 'flex';
          this.updateSidebarPlaylists();
          this.updateLibraryView();
          this.showToast('Foto playlist berhasil diperbarui!');
        } catch (err) {
          console.error(err);
          this.showToast('Gagal memproses gambar.', 'error');
        }
      };
    }

    if (saveOfflineBtn) {
      saveOfflineBtn.style.display = pl.songs.length > 0 ? 'flex' : 'none';
      saveOfflineBtn.onclick = async () => {
        if (!pl.songs.length) return;
        const quality = window.player?.fxState?.lossless ? 'lossless' : 'standard';
        this.showToast(`Menyimpan ${pl.songs.length} lagu ke mode offline...`, 'info');
        const res = await window.library.cachePlaylistOffline(pl.id, quality, (done, total) => {
          if (done === total) {
            this.renderFilteredDetailTracks();
            this.updateLibraryView();
          }
        });
        this.showToast(`Selesai: ${res.cached} lagu siap diputar offline${res.failed ? `, ${res.failed} gagal` : ''}.`, res.failed ? 'info' : 'success');
      };
    }

    if (importAudioBtn && detailAudioInput) {
      importAudioBtn.style.display = 'flex';
      importAudioBtn.onclick = () => {
        detailAudioInput.value = '';
        detailAudioInput.click();
      };
      detailAudioInput.onchange = async (e) => {
        const files = e.target.files;
        if (!files || !files.length) return;
        const imported = await window.library.importLocalAudioFiles(files, pl.id);
        this.updateLibraryView();
        this.openPlaylistDetail(pl.id);
        this.showToast(`${imported.length} file audio lokal ditambahkan ke "${pl.name}".`, 'success');
      };
    }

    if (delBtn) {
      delBtn.style.display = 'flex';
      delBtn.onclick = () => {
        if (confirm(window.i18n?.tr ? window.i18n.tr(`Hapus playlist "${pl.name}"?`, `Delete playlist "${pl.name}"?`) : `Hapus playlist "${pl.name}"?`)) {
          window.library.deletePlaylist(pl.id);
          this.updateSidebarPlaylists();
          this.switchView('library');
          this.showToast('Playlist dihapus.');
        }
      };
    }

    this.detailBaseSongs = [...pl.songs];
    this.detailInCustomPlaylist = true;
    this.detailPlaylistId = pl.id;
    if (filterInput) filterInput.value = '';
    if (sortSelect) sortSelect.value = 'default';
    if (filterBar) filterBar.style.display = pl.songs.length > 0 ? 'flex' : 'none';

    if (tracklist) {
      if (pl.songs.length === 0) {
        tracklist.innerHTML = `<p class="empty-text">Playlist ini masih kosong. Cari lagu atau impor audio lokal untuk memutarnya di sini!</p>`;
      } else {
        this.renderFilteredDetailTracks();
      }
    }
  }

  openOfflineView() {
    this.activePlaylistId = 'offline';
    this.switchView('playlist-detail');

    const cover = document.getElementById('detail-cover');
    const title = document.getElementById('detail-title');
    const desc = document.getElementById('detail-desc');
    const count = document.getElementById('detail-track-count');
    const delBtn = document.getElementById('btn-detail-delete-playlist');
    const renameBtn = document.getElementById('btn-detail-rename-playlist');
    const changeCoverBtn = document.getElementById('btn-detail-change-cover');
    const resetCoverBtn = document.getElementById('btn-detail-reset-cover');
    const saveOfflineBtn = document.getElementById('btn-detail-save-offline');
    const importAudioBtn = document.getElementById('btn-detail-import-audio');
    const detailAudioInput = document.getElementById('detail-import-audio-input');
    const filterBar = document.getElementById('playlist-filter-bar');
    const filterInput = document.getElementById('playlist-filter-input');
    const sortSelect = document.getElementById('playlist-sort-select');
    const tracklist = document.getElementById('detail-tracklist');

    const songs = window.library.getOfflineTracks();
    if (cover) {
      cover.classList.remove('editable-cover');
      cover.onclick = null;
      const firstThumb = songs.find(s => s.thumbnail)?.thumbnail;
      if (firstThumb) {
        const safeThumb = this.escapeHtml(this.safeImgUrl(firstThumb));
        cover.innerHTML = `<img src="${safeThumb}" alt="Offline Cover" class="detail-cover-img" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">`;
      } else {
        cover.innerHTML = `<svg viewBox="0 0 24 24" style="fill:#ffffff;"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>`;
      }
    }
    if (title) title.textContent = 'Lagu Offline & Audio Lokal';
    const totalMb = (window.library.getOfflineTotalBytes() / (1024 * 1024)).toFixed(1);
    if (desc) desc.textContent = `Tersimpan di perangkat (${totalMb} MB) • Bisa diputar tanpa internet dan ditambahkan ke playlist.`;
    if (delBtn) delBtn.style.display = 'none';
    if (renameBtn) renameBtn.style.display = 'none';
    if (changeCoverBtn) changeCoverBtn.style.display = 'none';
    if (resetCoverBtn) resetCoverBtn.style.display = 'none';
    if (saveOfflineBtn) saveOfflineBtn.style.display = 'none';
    if (importAudioBtn && detailAudioInput) {
      importAudioBtn.style.display = 'flex';
      importAudioBtn.onclick = () => {
        detailAudioInput.value = '';
        detailAudioInput.click();
      };
      detailAudioInput.onchange = async (e) => {
        const files = e.target.files;
        if (!files || !files.length) return;
        const imported = await window.library.importLocalAudioFiles(files);
        this.updateLibraryView();
        this.openOfflineView();
        this.showToast(`${imported.length} file audio lokal disimpan untuk putar offline!`, 'success');
      };
    }

    if (count) count.textContent = `${songs.length} lagu`;

    this.detailBaseSongs = [...songs];
    this.detailInCustomPlaylist = false;
    this.detailPlaylistId = null;
    if (filterInput) filterInput.value = '';
    if (sortSelect) sortSelect.value = 'default';
    if (filterBar) filterBar.style.display = songs.length > 0 ? 'flex' : 'none';

    if (tracklist) {
      if (songs.length === 0) {
        tracklist.innerHTML = `<p class="empty-text">Belum ada lagu offline. Klik tombol unduh pada lagu mana saja atau impor file FLAC/MP3/WAV dari perangkat Anda.</p>`;
      } else {
        this.renderFilteredDetailTracks();
      }
    }
  }

  renderFilteredDetailTracks() {
    const tracklist = document.getElementById('detail-tracklist');
    if (!tracklist) return;
    const q = (document.getElementById('playlist-filter-input')?.value || '').trim().toLowerCase();
    const sortBy = document.getElementById('playlist-sort-select')?.value || 'default';

    let list = [...(this.detailBaseSongs || [])];
    if (q) {
      list = list.filter(s =>
        (s.title || '').toLowerCase().includes(q) ||
        (s.artist || '').toLowerCase().includes(q)
      );
    }
    if (sortBy === 'title') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sortBy === 'artist') {
      list.sort((a, b) => (a.artist || '').localeCompare(b.artist || ''));
    }

    tracklist.innerHTML = '';
    if (list.length === 0) {
      tracklist.innerHTML = `<p class="empty-text">Tidak ada lagu yang cocok dengan filter "${this.escapeHtml(q)}".</p>`;
      return;
    }
    this.renderTrackRows(tracklist, list, list, this.detailInCustomPlaylist, this.detailPlaylistId);
  }

  // --- Right Drawer (Desktop & Mobile Sheet) ---
  initDrawers() {
    const appLayout = document.getElementById('app');
    const btnNowPlaying = document.getElementById('btn-nowplaying-toggle');
    const btnLyrics = document.getElementById('btn-lyrics-toggle');
    const btnQueue = document.getElementById('btn-queue-toggle');
    const btnClose = document.getElementById('btn-close-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const tabs = document.querySelectorAll('.drawer-tab');

    const openDrawer = (tabName) => {
      if (tabName === 'nowplaying' && this.isMobileDevice?.()) tabName = 'lyrics';
      const wasOpen = appLayout.classList.contains('drawer-open');
      appLayout.classList.add('drawer-open');
      if (!wasOpen) this.pushBackState?.();
      tabs.forEach(t => t.classList.toggle('active', t.dataset.drawer === tabName));
      document.querySelectorAll('.drawer-body').forEach(b => {
        b.classList.toggle('active', b.id === `drawer-${tabName}-content`);
      });

      if (btnNowPlaying) btnNowPlaying.classList.toggle('active', tabName === 'nowplaying');
      if (btnLyrics) btnLyrics.classList.toggle('active', tabName === 'lyrics');
      if (btnQueue) btnQueue.classList.toggle('active', tabName === 'queue');

      if (tabName === 'queue') this.updateQueueUI();
      if (tabName === 'lyrics' && window.lyricsManager) {
        setTimeout(() => window.lyricsManager.recenter(), 80);
      }
    };

    window.openAppDrawer = openDrawer;

    const closeDrawer = () => {
      appLayout.classList.remove('drawer-open');
      if (btnNowPlaying) btnNowPlaying.classList.remove('active');
      if (btnLyrics) btnLyrics.classList.remove('active');
      if (btnQueue) btnQueue.classList.remove('active');
    };
    this._closeDrawer = closeDrawer;

    if (btnNowPlaying) {
      btnNowPlaying.addEventListener('click', () => {
        if (appLayout.classList.contains('drawer-open') && document.getElementById('drawer-nowplaying-content').classList.contains('active')) {
          closeDrawer();
        } else {
          openDrawer('nowplaying');
        }
      });
    }

    if (btnLyrics) {
      btnLyrics.addEventListener('click', () => {
        if (appLayout.classList.contains('drawer-open') && document.getElementById('drawer-lyrics-content').classList.contains('active')) {
          closeDrawer();
        } else {
          openDrawer('lyrics');
        }
      });
    }

    if (btnQueue) {
      btnQueue.addEventListener('click', () => {
        if (appLayout.classList.contains('drawer-open') && document.getElementById('drawer-queue-content').classList.contains('active')) {
          closeDrawer();
        } else {
          openDrawer('queue');
        }
      });
    }

    const rightDrawer = document.getElementById('right-drawer');
    const btnZoom = document.getElementById('btn-zoom-apple-music');
    const btnLyricsZoom = document.getElementById('btn-lyrics-zoom');

    const setAppleZoom = (enable) => {
      if (!rightDrawer) return;
      clearTimeout(this._zoomCloseTimer);
      rightDrawer.removeEventListener('animationend', this._zoomCloseEnd);
      if (enable) {
        rightDrawer.classList.remove('apple-zoom-closing', 'drawer-dock-in');
        document.body.classList.remove('apple-zoom-closing');
        if (!appLayout.classList.contains('drawer-open')) {
          openDrawer('lyrics');
        }
        rightDrawer.classList.add('apple-zoom');
        document.body.classList.add('apple-zoom-open');
      } else {
        if (!rightDrawer.classList.contains('apple-zoom')) return;
        rightDrawer.classList.add('apple-zoom-closing');
        document.body.classList.add('apple-zoom-closing');
        const finish = () => {
          clearTimeout(this._zoomCloseTimer);
          rightDrawer.removeEventListener('animationend', this._zoomCloseEnd);
          rightDrawer.classList.remove('apple-zoom', 'apple-zoom-closing');
          document.body.classList.remove('apple-zoom-open', 'apple-zoom-closing');
          rightDrawer.classList.remove('drawer-dock-in');
          void rightDrawer.offsetWidth;
          rightDrawer.classList.add('drawer-dock-in');
          setTimeout(() => rightDrawer.classList.remove('drawer-dock-in'), 340);
        };
        // Tunggu animasi keluar benar-benar selesai, bukan hitungan waktu tetap
        this._zoomCloseEnd = (e) => {
          if (e.target === rightDrawer && e.animationName === 'appleZoomOut') finish();
        };
        rightDrawer.addEventListener('animationend', this._zoomCloseEnd);
        const animated = getComputedStyle(rightDrawer).animationName === 'appleZoomOut';
        this._zoomCloseTimer = setTimeout(finish, animated ? 1000 : 280);
      }

      const expandIcon = btnZoom?.querySelector('.icon-expand');
      const collapseIcon = btnZoom?.querySelector('.icon-collapse');
      if (expandIcon) expandIcon.style.display = enable ? 'none' : 'block';
      if (collapseIcon) collapseIcon.style.display = enable ? 'block' : 'none';
      if (btnZoom) btnZoom.classList.toggle('active', enable);

      if (enable && window.player) {
        window.player.updateSoundCardUI(window.player.currentSong);
      }
      setTimeout(() => {
        if (window.lyricsManager && window.lyricsManager.activeIndex >= 0) {
          const activeEl = window.lyricsManager.currentLyrics[window.lyricsManager.activeIndex]?.el;
          if (activeEl) window.lyricsManager.scrollToActiveLine(activeEl);
        }
      }, 150);
    };

    if (btnZoom) {
      btnZoom.addEventListener('click', () => {
        const next = !rightDrawer?.classList.contains('apple-zoom');
        setAppleZoom(next);
      });
    }

    if (btnLyricsZoom) {
      btnLyricsZoom.addEventListener('click', () => {
        const next = !rightDrawer?.classList.contains('apple-zoom');
        setAppleZoom(next);
      });
    }

    // Clicking album art card in Sound Card opens Apple Music Fullscreen Zoom
    const scArtWrap = document.querySelector('.soundcard-art-wrap');
    if (scArtWrap) {
      scArtWrap.style.cursor = 'pointer';
      scArtWrap.title = 'Klik untuk tampilan Fullscreen Apple Music';
      scArtWrap.addEventListener('click', () => {
        if (!rightDrawer?.classList.contains('apple-zoom')) {
          setAppleZoom(true);
        }
      });
    }

    document.getElementById('btn-apple-zoom-close')?.addEventListener('click', () => setAppleZoom(false));
    document.getElementById('zoom-play-pause')?.addEventListener('click', () => window.player?.togglePlayPause());
    document.getElementById('zoom-prev')?.addEventListener('click', () => window.player?.playPrev());
    document.getElementById('zoom-next')?.addEventListener('click', () => window.player?.playNext());
    document.getElementById('zoom-shuffle')?.addEventListener('click', () => window.player?.toggleShuffle());
    document.getElementById('zoom-repeat')?.addEventListener('click', () => window.player?.cycleRepeat());
    document.getElementById('zoom-more-btn')?.addEventListener('click', () => {
      if (window.player?.currentSong) this.openContextModal(window.player.currentSong);
    });
    document.getElementById('zoom-volume-slider')?.addEventListener('input', (e) => {
      window.player?.setVolume(parseFloat(e.target.value));
    });
    document.getElementById('zoom-progress-bg')?.addEventListener('click', (e) => {
      const audio = window.player?.audio;
      if (!audio || !audio.duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && rightDrawer?.classList.contains('apple-zoom')) {
        setAppleZoom(false);
      }
    });

    if (btnClose) {
      btnClose.addEventListener('click', () => {
        setAppleZoom(false);
        closeDrawer();
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', () => {
        setAppleZoom(false);
        closeDrawer();
      });
    }

    // Clicking desktop player song thumbnail or title opens the Now Playing Sound Card
    const dtThumbWrap = document.getElementById('player-thumb-wrapper');
    const dtTitle = document.getElementById('player-title');
    if (dtThumbWrap) {
      dtThumbWrap.style.cursor = 'pointer';
      dtThumbWrap.addEventListener('click', () => openDrawer('nowplaying'));
    }
    if (dtTitle) {
      dtTitle.addEventListener('click', () => openDrawer('nowplaying'));
    }

    // Sound Card Like button
    const scLikeBtn = document.getElementById('soundcard-like-btn');
    if (scLikeBtn) {
      scLikeBtn.addEventListener('click', () => {
        const cur = window.player?.currentSong;
        if (cur && window.library) {
          const liked = window.library.toggleLike(cur);
          this.syncLikeState(cur.id);
          this.showToast(liked ? 'Ditambahkan ke Lagu yang Disukai' : 'Dihapus dari Lagu yang Disukai');
        }
      });
    }

    // Sound Card Up-Next click to play
    const upnextCard = document.getElementById('soundcard-upnext-card');
    if (upnextCard) {
      upnextCard.addEventListener('click', () => {
        if (window.player && window.player.queue.length > 0) {
          window.player.playNext();
        }
      });
    }

    tabs.forEach(t => {
      t.addEventListener('click', (e) => {
        openDrawer(e.currentTarget.dataset.drawer);
      });
    });

    const refreshQueueBtn = document.getElementById('btn-refresh-queue');
    if (refreshQueueBtn) {
      refreshQueueBtn.addEventListener('click', async () => {
        if (!window.player || !window.player.currentSong) {
          this.showToast('Putar lagu terlebih dahulu untuk meracik antrean.');
          return;
        }
        if (refreshQueueBtn.classList.contains('spinning')) return;
        refreshQueueBtn.classList.add('spinning');
        try {
          const ok = await window.player.refreshUpcomingQueue();
          if (ok) {
            this.showToast(window.player.isRadioMode ? 'Antrean radio diracik ulang!' : 'Urutan antrean diperbarui!');
          }
        } finally {
          refreshQueueBtn.classList.remove('spinning');
        }
      });
    }

    const saveQueueBtn = document.getElementById('btn-save-queue');
    if (saveQueueBtn) {
      saveQueueBtn.addEventListener('click', () => {
        const queue = window.player?.queue || [];
        if (queue.length === 0) {
          this.showToast('Antrean masih kosong.');
          return;
        }
        const defaultName = window.player?.currentSong
          ? `Mix ${window.player.currentSong.artist || window.player.currentSong.title}`.slice(0, 40)
          : `Antrean ${new Date().toLocaleDateString('id-ID')}`;
        const name = prompt(window.i18n?.tr ? window.i18n.tr('Simpan antrean ini sebagai playlist baru:', 'Save this queue as a new playlist:') : 'Simpan antrean ini sebagai playlist baru:', defaultName);
        if (name && name.trim()) {
          const pl = window.library.createPlaylist(name.trim());
          if (pl) {
            queue.forEach(s => window.library.addSongToPlaylist(pl.id, s));
            this.updateSidebarPlaylists();
            this.updateLibraryView();
            this.showToast(`Antrean (${queue.length} lagu) disimpan ke "${pl.name}"!`, 'success');
          }
        }
      });
    }

    const clearQueueBtn = document.getElementById('btn-clear-queue');
    if (clearQueueBtn) {
      clearQueueBtn.addEventListener('click', () => {
        if (window.player) {
          window.player.queue = window.player.currentSong ? [window.player.currentSong] : [];
          window.player.queueIndex = 0;
          this.updateQueueUI();
          if (window.player.currentSong) window.player.updateSoundCardUI(window.player.currentSong);
          this.showToast('Antrean dibersihkan.');
        }
      });
    }
  }

  // --- Mobile Mini Player & Fullscreen Modal ---
  initMobileModals() {
    const miniInfo = document.getElementById('mini-info-tap');
    const miniThumb = document.querySelector('.mini-thumb-wrap');
    const fsModal = document.getElementById('fullscreen-player-modal');
    const fsDismiss = document.getElementById('btn-fs-dismiss');
    const fsMenuBtn = document.getElementById('btn-fs-menu');

    const openFs = () => {
      if (fsModal) {
        fsModal.classList.add('open');
        this.pushBackState();
        document.body.classList.add('fullscreen-open');
        if (window.player) {
          window.player.updateSoundCardUI(window.player.currentSong);
        }
      }
    };

    const closeFs = () => {
      if (fsModal) {
        fsModal.classList.remove('open');
        document.body.classList.remove('fullscreen-open');
      }
    };

    if (miniInfo) miniInfo.addEventListener('click', openFs);
    if (miniThumb) miniThumb.addEventListener('click', openFs);

    if (fsDismiss && fsModal) {
      fsDismiss.addEventListener('click', closeFs);
    }

    if (fsMenuBtn) {
      fsMenuBtn.addEventListener('click', () => {
        const cur = window.player?.currentSong;
        if (!cur) {
          this.showToast('Putar lagu terlebih dahulu.');
          return;
        }
        const tEl = document.getElementById('track-menu-title');
        const aEl = document.getElementById('track-menu-artist');
        if (tEl) tEl.textContent = cur.title || 'Opsi Lagu';
        if (aEl) aEl.textContent = cur.artist || '';
        this.openModal('modal-track-menu');
      });
    }

    // Touch swipe down on fullscreen player: only trigger from header or when at top
    if (fsModal) {
      let touchStartY = 0;
      let startFromHeader = false;
      fsModal.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
        startFromHeader = touchStartY < 120 || fsModal.scrollTop <= 0;
      }, { passive: true });

      fsModal.addEventListener('touchmove', (e) => {
        if (!startFromHeader || fsModal.scrollTop > 5) return;
        const deltaY = e.touches[0].clientY - touchStartY;
        if (deltaY > 90) {
          closeFs();
          startFromHeader = false;
        }
      }, { passive: true });
    }

    // Touch swipe down to dismiss mobile drawer bottom sheet
    const drawer = document.getElementById('right-drawer');
    if (drawer) {
      let drawerTouchStartY = 0;
      let canDismissDrawer = false;
      drawer.addEventListener('touchstart', (e) => {
        drawerTouchStartY = e.touches[0].clientY;
        canDismissDrawer = drawerTouchStartY < 100 || drawer.scrollTop <= 0;
      }, { passive: true });

      drawer.addEventListener('touchmove', (e) => {
        if (!canDismissDrawer || drawer.scrollTop > 5) return;
        const deltaY = e.touches[0].clientY - drawerTouchStartY;
        if (deltaY > 90) {
          if (this._closeDrawer) this._closeDrawer();
          else document.getElementById('app')?.classList.remove('drawer-open');
          canDismissDrawer = false;
        }
      }, { passive: true });
    }

    // Mobile fullscreen action buttons
    const fsBtnSoundcard = document.getElementById('fs-btn-soundcard');
    if (fsBtnSoundcard) {
      fsBtnSoundcard.addEventListener('click', () => {
        if (window.openAppDrawer) window.openAppDrawer('nowplaying');
      });
    }

    const fsBtnLyrics = document.getElementById('fs-btn-lyrics');
    if (fsBtnLyrics) {
      fsBtnLyrics.addEventListener('click', () => {
        if (window.openAppDrawer) window.openAppDrawer('lyrics');
      });
    }

    const fsBtnQueue = document.getElementById('fs-btn-queue');
    if (fsBtnQueue) {
      fsBtnQueue.addEventListener('click', () => {
        if (window.openAppDrawer) window.openAppDrawer('queue');
      });
    }

    const fsBtnSleep = document.getElementById('fs-btn-sleep');
    if (fsBtnSleep) {
      fsBtnSleep.addEventListener('click', () => {
        this.openModal('modal-sleep-timer');
      });
    }
  }

  // --- Track Rows Rendering (60fps Optimized) ---
  renderTrackRows(container, songs, queueContext = null, inCustomPlaylist = false, playlistId = null) {
    if (!container || !Array.isArray(songs)) return;

    const currentSongId = window.player?.currentSong?.id;
    const fragment = document.createDocumentFragment();

    songs.forEach((song, index) => {
      const row = document.createElement('div');
      row.className = `track-row ${currentSongId === song.id ? 'active' : ''}`;
      row.dataset.id = song.id;

      const isLiked = window.library.isLiked(song.id);
      const isOffline = window.library.isOfflineSaved(song.id);
      const offlineMeta = isOffline ? window.library.getOfflineTrackMeta(song.id) : null;
      const isLossless = Boolean((song.isLocal && song.lossless) || (offlineMeta?.isLocal && offlineMeta?.lossless));
      const losslessBadge = isLossless ? `<span class="track-badge-lossless" title="Audio Lossless">FLAC</span>` : '';

      const sourceLabel = song.engine === 'local'
        ? 'Lokal'
        : (song.engine === 'soundcloud' ? 'SoundCloud' : (song.engine === 'youtube' ? 'YouTube' : 'YT Music'));
      const sourceClass = song.engine === 'local' ? 'badge-local' : (song.engine === 'soundcloud' ? 'badge-sc' : (song.engine === 'youtube' ? 'badge-yt' : 'badge-ytm'));
      const offlineBadge = isOffline ? `<span class="track-badge-offline" title="Siap diputar tanpa internet">OFFLINE</span>` : '';

      const safeThumb = this.escapeHtml(this.safeImgUrl(song.thumbnail));
      row.innerHTML = `
        <div class="track-num">${index + 1}</div>
        <svg class="track-row-play-icon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        <img class="track-thumb" src="${safeThumb}" alt="Cover" loading="lazy" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">
        <div class="track-info-col">
          <div class="track-title-text" title="${this.escapeHtml(song.title)}">${this.escapeHtml(song.title)} ${offlineBadge}${losslessBadge}</div>
          <div class="track-artist-text artist-link" title="Lihat artis: ${this.escapeHtml(song.artist)}">${this.escapeHtml(song.artist)}</div>
        </div>
        <div class="track-source-col">
          <span class="track-source-pill ${sourceClass}">${sourceLabel}</span>
        </div>
        <div class="track-duration-col">${this.escapeHtml(song.duration || '')}</div>
        <div class="track-action-col">
          <button class="btn-track-action btn-row-next" title="Putar Berikutnya">
            <svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>
          </button>
          <button class="btn-track-action btn-row-download ${isOffline ? 'saved' : ''}" title="${isOffline ? 'Tersimpan Offline (klik untuk ekspor file)' : 'Simpan untuk Putar Offline'}">
            <svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2zm7-18v10.17l3.59-3.58L17 10l-5 5-5-5 1.41-1.41L11 12.17V2h1z"/></svg>
          </button>
          <button class="btn-track-action btn-row-like ${isLiked ? 'liked' : ''}" title="Sukai">
            <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          </button>
          <button class="btn-track-action btn-row-more" title="Opsi">
            <svg viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
          </button>
        </div>
      `;

      // Play on click
      row.addEventListener('click', (e) => {
        if (e.target.closest('.track-action-col') || e.target.closest('.artist-link')) return;
        if (window.player) {
          const ctx = queueContext === 'radio' ? 'radio' : (queueContext || songs);
          window.player.playSong(song, ctx);
        }
      });

      // Artist click -> Artist Detail View
      const artistEl = row.querySelector('.artist-link');
      if (artistEl && song.artist) {
        artistEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.openArtistView(song.artist);
        });
      }

      // Play Next button click
      const nextBtn = row.querySelector('.btn-row-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          window.player?.playNextInQueue(song);
        });
      }

      // Download button click
      const dlBtn = row.querySelector('.btn-row-download');
      if (dlBtn) {
        dlBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.downloadSong(song);
        });
      }

      // Like button click
      const likeBtn = row.querySelector('.btn-row-like');
      if (likeBtn) {
        likeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const liked = window.library.toggleLike(song);
          this.syncLikeState(song.id);
          this.showToast(liked ? 'Ditambahkan ke Lagu yang Disukai' : 'Dihapus dari Lagu yang Disukai');
          if (this.currentView === 'liked' || this.activePlaylistId === 'liked') {
            if (document.getElementById('view-playlist-detail')?.classList.contains('active')) {
              this.openLikedView();
            }
          }
        });
      }

      // More options button (Add to playlist / Remove)
      const moreBtn = row.querySelector('.btn-row-more');
      if (moreBtn) {
        moreBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.openAddToPlaylistModal(song, inCustomPlaylist ? playlistId : null);
        });
      }

      fragment.appendChild(row);
    });

    container.appendChild(fragment);
  }

  highlightActiveSong(songId) {
    document.querySelectorAll('.track-row').forEach(row => {
      row.classList.toggle('active', row.dataset.id === songId);
    });
    document.querySelectorAll('.chart-row').forEach(row => {
      row.classList.toggle('active', row.dataset.id === songId);
    });
    document.querySelectorAll('.music-card[data-id]').forEach(card => {
      card.classList.toggle('playing-card', card.dataset.id === songId);
    });
  }

  syncLikeState(songId) {
    if (!songId || !window.library) return;
    const liked = window.library.isLiked(songId);
    document.querySelectorAll(`.track-row[data-id="${CSS.escape(songId)}"] .btn-row-like`).forEach(b => {
      b.classList.toggle('liked', liked);
    });
    document.querySelectorAll(`.music-card[data-id="${CSS.escape(songId)}"] .card-like-btn`).forEach(b => {
      b.classList.toggle('liked', liked);
    });
    document.querySelectorAll(`.chart-row[data-id="${CSS.escape(songId)}"] .chart-like-btn`).forEach(b => {
      b.classList.toggle('liked', liked);
    });
    if (window.player?.currentSong?.id === songId) {
      window.player.updateLikeButton(window.player.dtLikeBtn, songId);
      window.player.updateLikeButton(window.player.mbMiniLikeBtn, songId);
      window.player.updateLikeButton(window.player.fsLikeBtn, songId);
      window.player.updateLikeButton(window.player.scLikeBtn, songId);
    }
  }

  escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  safeImgUrl(url) {
    const fallback = 'icons/cover-placeholder.svg?v=4.3.0';
    if (!url || typeof url !== 'string') return fallback;
    if (url.startsWith('icons/') || url.startsWith('data:image/')) return url;
    try {
      const parsed = new URL(url, window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    } catch {}
    return fallback;
  }

  createMusicCard(song, queue, rank = null) {
    const card = document.createElement('div');
    const isPlayingThis = window.player?.currentSong?.id === song.id;
    card.className = `music-card${isPlayingThis ? ' playing-card' : ''}`;
    if (song.id) card.dataset.id = song.id;
    const safeTitle = this.escapeHtml(song.title || 'Tanpa Judul');
    const safeArtist = this.escapeHtml(song.artist || 'Artis Tidak Diketahui');
    const safeThumb = this.escapeHtml(this.safeImgUrl(song.thumbnail));
    const isLiked = window.library?.isLiked?.(song.id);

    card.innerHTML = `
      <div class="card-thumb-wrap">
        <img src="${safeThumb}" alt="${safeTitle}" loading="lazy" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">
        ${rank ? `<span class="card-rank-badge">${rank}</span>` : ''}
        <button type="button" class="card-like-btn ${isLiked ? 'liked' : ''}" title="Sukai lagu">
          <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
        </button>
        <button type="button" class="card-play-btn" title="Putar">
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
      </div>
      <div class="card-title" title="${safeTitle}">${safeTitle}</div>
      <div class="card-artist" title="${safeArtist}">${safeArtist}</div>
    `;

    const likeBtn = card.querySelector('.card-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!window.library) return;
        const liked = window.library.toggleLike(song);
        this.syncLikeState(song.id);
        this.showToast(liked ? 'Ditambahkan ke Lagu yang Disukai' : 'Dihapus dari Lagu yang Disukai');
      });
    }

    card.addEventListener('click', () => {
      if (window.player) {
        window.player.playSong(song, queue);
      }
    });
    return card;
  }

  createChartRow(song, queue, rank) {
    const row = document.createElement('div');
    const isPlayingThis = window.player?.currentSong?.id === song.id;
    row.className = `chart-row${isPlayingThis ? ' active' : ''}`;
    if (song.id) row.dataset.id = song.id;
    const safeTitle = this.escapeHtml(song.title || 'Tanpa Judul');
    const safeArtist = this.escapeHtml(song.artist || 'Artis Tidak Diketahui');
    const safeThumb = this.escapeHtml(this.safeImgUrl(song.thumbnail));
    const safeDur = this.escapeHtml(song.duration || '');
    const isLiked = window.library?.isLiked?.(song.id);

    row.innerHTML = `
      <span class="chart-rank ${rank <= 3 ? 'top3' : ''}">${String(rank).padStart(2, '0')}</span>
      <div class="chart-thumb-wrap">
        <img src="${safeThumb}" alt="${safeTitle}" loading="lazy" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">
        <div class="chart-play-overlay"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div>
      </div>
      <div class="chart-meta">
        <div class="chart-title" title="${safeTitle}">${safeTitle}</div>
        <div class="chart-artist" title="${safeArtist}">${safeArtist}</div>
      </div>
      <span class="chart-dur">${safeDur}</span>
      <button type="button" class="chart-like-btn ${isLiked ? 'liked' : ''}" title="Sukai">
        <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
      </button>
    `;

    const likeBtn = row.querySelector('.chart-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!window.library) return;
        const liked = window.library.toggleLike(song);
        this.syncLikeState(song.id);
        this.showToast(liked ? 'Ditambahkan ke Lagu yang Disukai' : 'Dihapus dari Lagu yang Disukai');
      });
    }

    row.addEventListener('click', () => {
      if (window.player) {
        window.player.playSong(song, queue);
      }
    });
    return row;
  }

  // --- Render Personalized "Yang Mungkin Anda Suka" Album ---
  renderForYouAlbum(album) {
    const container = document.getElementById('home-for-you-container');
    if (!container || !album || !Array.isArray(album.items) || album.items.length === 0) {
      if (container) container.innerHTML = '';
      return;
    }

    const covers = album.items.slice(0, 4).map(s => this.safeImgUrl(s.thumbnail));
    while (covers.length < 4) covers.push(covers[0] || 'icons/cover-placeholder.svg?v=4.3.0');

    const safeTitle = this.escapeHtml(album.title || 'Yang Mungkin Anda Suka');
    const safeSubtitle = this.escapeHtml(album.subtitle || 'Diracik dari artis & genre favoritmu');

    container.innerHTML = `
      <div class="for-you-album-card">
        <div class="for-you-album-top">
          <div class="for-you-mosaic" aria-hidden="true">
            ${covers.map(src => `<img src="${this.escapeHtml(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">`).join('')}
          </div>
          <div class="for-you-meta">
            <span class="for-you-badge">Mix Personal • ${album.items.length} lagu</span>
            <h2 class="for-you-title">${safeTitle}</h2>
            <p class="for-you-subtitle">${safeSubtitle}</p>
            <div class="for-you-actions">
              <button type="button" class="btn-play-primary" id="btn-play-foryou-album">
                <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                <span>Putar Album</span>
              </button>
            </div>
          </div>
        </div>
        <div class="shelf-grid for-you-grid"></div>
      </div>
    `;

    const playBtn = container.querySelector('#btn-play-foryou-album');

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (window.player && album.items.length > 0) {
          window.player.playSong(album.items[0], album.items);
        }
      });
    }

    const grid = container.querySelector('.for-you-grid');
    album.items.forEach(song => {
      grid.appendChild(this.createMusicCard(song, album.items));
    });
    if (window.i18n?.getLang?.() === 'en') {
      window.i18n.applyLanguage('en');
    }
  }

  // --- Render Home Shelves & Ranked Charts ---
  renderTrendingCategoryTracks(tracks, titleText = 'Lagu Populer Saat Ini') {
    const section = document.getElementById('category-results-section');
    const titleEl = document.getElementById('category-results-title');
    const listEl = document.getElementById('category-tracklist');
    if (!listEl) return;
    if (section) section.style.display = 'block';
    if (titleEl) titleEl.textContent = titleText;
    listEl.innerHTML = '';
    if (!Array.isArray(tracks) || tracks.length === 0) {
      listEl.innerHTML = '<p class="empty-text">Belum ada lagu ditemukan untuk kategori ini.</p>';
      return;
    }
    this.renderTrackRows(listEl, tracks, tracks);
  }

  renderHomeShelves(data) {
    const container = document.getElementById('home-shelves-container');
    if (!container || !data || !Array.isArray(data.sections)) return;

    this.homePrimaryQueue = [];
    container.innerHTML = '';
    const fragment = document.createDocumentFragment();

    data.sections.forEach(section => {
      if (!Array.isArray(section.items) || section.items.length === 0) return;
      if (this.homePrimaryQueue.length === 0) {
        this.homePrimaryQueue = section.items;
      }

      const shelf = document.createElement('div');
      shelf.className = 'shelf-section';

      const subHtml = section.subtitle
        ? `<p class="shelf-subtitle">${this.escapeHtml(section.subtitle)}</p>`
        : '';

      shelf.innerHTML = `
        <div class="shelf-header">
          <div class="shelf-header-text">
            <h2 class="shelf-title">${this.escapeHtml(section.title)}</h2>
            ${subHtml}
          </div>
          <button type="button" class="btn-shelf-play" title="Putar semua di ${this.escapeHtml(section.title)}">
            <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            <span>Putar Semua</span>
          </button>
        </div>
        <div class="${section.layout === 'chart' ? 'chart-list-grid' : 'shelf-carousel'}"></div>
      `;

      const playAllBtn = shelf.querySelector('.btn-shelf-play');
      if (playAllBtn) {
        playAllBtn.addEventListener('click', () => {
          if (window.player && section.items.length > 0) {
            window.player.playSong(section.items[0], section.items);
          }
        });
      }

      const body = shelf.querySelector(section.layout === 'chart' ? '.chart-list-grid' : '.shelf-carousel');
      section.items.forEach((song, idx) => {
        if (section.layout === 'chart') {
          body.appendChild(this.createChartRow(song, section.items, idx + 1));
        } else {
          body.appendChild(this.createMusicCard(song, section.items));
        }
      });

      fragment.appendChild(shelf);
    });

    container.appendChild(fragment);
    if (!this._trendingCategorySelected && this.homePrimaryQueue.length > 0) {
      this.renderTrendingCategoryTracks(this.homePrimaryQueue.slice(0, 12), 'Lagu Populer Saat Ini');
    }
    if (window.i18n?.getLang?.() === 'en') {
      window.i18n.applyLanguage('en');
    }
  }

  // --- Library & Sidebar Playlists Sync ---
  updateSidebarPlaylists() {
    const list = document.getElementById('sidebar-playlist-items');
    if (!list) return;
    list.innerHTML = '';

    const playlists = window.library.getPlaylists();
    playlists.forEach(pl => {
      const li = document.createElement('li');
      li.className = `playlist-item ${this.activePlaylistId === pl.id ? 'active' : ''}`;
      if (pl.cover) {
        const img = document.createElement('img');
        img.src = pl.cover;
        img.alt = '';
        img.className = 'sidebar-playlist-thumb';
        const span = document.createElement('span');
        span.textContent = pl.name;
        li.appendChild(img);
        li.appendChild(span);
      } else {
        li.textContent = pl.name;
      }
      li.addEventListener('click', () => {
        this.openPlaylistDetail(pl.id);
      });
      list.appendChild(li);
    });
  }

  updateLibraryView() {
    // Liked songs count
    const likedCount = document.getElementById('library-liked-count');
    const likedSongs = window.library.getLikedSongs();
    if (likedCount) likedCount.textContent = `${likedSongs.length} lagu`;

    // Offline songs count, storage size & album mosaic
    const offlineCountEl = document.getElementById('library-offline-count');
    const offlineMosaicEl = document.getElementById('offline-card-mosaic');
    const offTracks = window.library.getOfflineTracks();
    if (offlineCountEl) {
      const totalMb = (window.library.getOfflineTotalBytes() / (1024 * 1024)).toFixed(1);
      offlineCountEl.textContent = offTracks.length > 0
        ? `${offTracks.length} lagu • ${totalMb} MB`
        : '0 lagu tersimpan';
    }
    if (offlineMosaicEl) {
      if (offTracks.length === 0) {
        offlineMosaicEl.classList.remove('has-grid');
        offlineMosaicEl.innerHTML = `
          <div class="offline-mosaic-empty">
            <svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
          </div>
        `;
      } else {
        const covers = offTracks.slice(0, 4).map(s => this.safeImgUrl(s.thumbnail));
        while (covers.length < 4) covers.push(covers[0] || 'icons/cover-placeholder.svg?v=4.4.0');
        offlineMosaicEl.classList.add('has-grid');
        offlineMosaicEl.innerHTML = covers
          .map(src => `<img src="${this.escapeHtml(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">`)
          .join('');
      }
    }

    // Dynamic playlists grid
    const grid = document.getElementById('library-playlists-grid');
    if (grid) {
      grid.innerHTML = '';
      const playlists = window.library.getPlaylists();
      playlists.forEach(pl => {
        const card = document.createElement('div');
        card.className = 'music-card';
        const safeName = this.escapeHtml(pl.name);
        const safeCover = pl.cover ? this.escapeHtml(this.safeImgUrl(pl.cover)) : '';
        const thumbMarkup = safeCover
          ? `<img src="${safeCover}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">`
          : `<svg viewBox="0 0 24 24" style="width:48px;height:48px;fill:#b3b3b3;"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>`;
        card.innerHTML = `
          <div class="card-thumb-wrap" style="background:#282828; display:flex; align-items:center; justify-content:center;">
            ${thumbMarkup}
            <button type="button" class="card-play-btn" title="Putar Playlist">
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </button>
          </div>
          <div class="card-title">${safeName}</div>
          <div class="card-artist">${pl.songs.length} lagu</div>
        `;

        card.querySelector('.card-play-btn')?.addEventListener('click', (e) => {
          e.stopPropagation();
          if (pl.songs.length > 0 && window.player) {
            window.player.playSong(pl.songs[0], pl.songs);
          } else {
            this.showToast('Playlist ini masih kosong.');
          }
        });

        card.addEventListener('click', () => {
          this.openPlaylistDetail(pl.id);
        });

        grid.appendChild(card);
      });
    }

    // Mini Stats
    if (typeof window.library.getListeningStats === 'function') {
      const stats = window.library.getListeningStats();
      const elPlays = document.getElementById('stat-total-plays');
      const elUnique = document.getElementById('stat-unique-tracks');
      const elLiked = document.getElementById('stat-liked-count');
      const elPl = document.getElementById('stat-playlist-count');
      if (elPlays) elPlays.textContent = stats.totalPlays;
      if (elUnique) elUnique.textContent = stats.uniqueTracks;
      if (elLiked) elLiked.textContent = stats.likedCount;
      if (elPl) elPl.textContent = stats.playlistCount;
    }

    // Top Played tracklist
    const topPlayedList = document.getElementById('top-played-tracklist');
    if (topPlayedList && typeof window.library.getTopPlayedSongs === 'function') {
      const topEntries = window.library.getTopPlayedSongs(8);
      if (topEntries.length === 0) {
        topPlayedList.innerHTML = `<p class="empty-text">Putar beberapa lagu untuk melihat statistik favorit Anda.</p>`;
      } else {
        topPlayedList.innerHTML = '';
        const topSongs = topEntries.map(e => e.song);
        this.renderTrackRows(topPlayedList, topSongs, topSongs);
        topPlayedList.querySelectorAll('.track-row').forEach((row, idx) => {
          const count = topEntries[idx]?.count || 1;
          const durCol = row.querySelector('.track-duration-col');
          if (durCol) {
            durCol.innerHTML = `<span class="play-count-badge">${count}×</span> ${this.escapeHtml(topEntries[idx].song.duration || '')}`;
          }
        });
      }
    }

    // History tracklist
    const historyList = document.getElementById('history-tracklist');
    if (historyList) {
      const history = window.library.getHistory();
      if (history.length === 0) {
        historyList.innerHTML = `<p class="empty-text">Belum ada riwayat lagu yang diputar.</p>`;
      } else {
        historyList.innerHTML = '';
        this.renderTrackRows(historyList, history.slice(0, 15), history);
      }
    }
  }

  updateQueueUI() {
    const nowPlayingEl = document.getElementById('queue-now-playing-item');
    const upcomingList = document.getElementById('queue-upcoming-list');
    if (!window.player) return;

    const cur = window.player.currentSong;
    if (nowPlayingEl) {
      nowPlayingEl.innerHTML = cur ? `
        <div class="queue-item">
          <img class="queue-thumb" src="${this.escapeHtml(this.safeImgUrl(cur.thumbnail))}" alt="Cover" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">
          <div class="queue-item-info">
            <div class="queue-item-title">${this.escapeHtml(cur.title)}</div>
            <div class="queue-item-artist">${this.escapeHtml(cur.artist)}</div>
          </div>
        </div>
      ` : '<p class="empty-text">Tidak ada lagu yang sedang diputar.</p>';
    }

    if (upcomingList) {
      upcomingList.innerHTML = '';
      const queue = window.player.queue;
      const curIndex = window.player.queueIndex;
      const upcoming = queue.slice(curIndex + 1);

      if (window.player.isRadioMode && cur) {
        const modeTag = document.createElement('div');
        modeTag.className = 'queue-mode-pill';
        modeTag.innerHTML = `<span class="queue-mode-dot"></span><span>Putar Otomatis • Lagu Serupa</span>`;
        upcomingList.appendChild(modeTag);
      }

      if (upcoming.length === 0) {
        if (cur && window.player.isRadioMode && !window.player._radioFetching) {
          window.player.populateAlgorithmQueue(cur, true);
        }
        const msg = window.player._radioFetching
          ? 'Meracik antrean lagu serupa...'
          : 'Antrean selesai atau kosong.';
        const empty = document.createElement('p');
        empty.className = 'empty-text';
        empty.textContent = msg;
        upcomingList.appendChild(empty);
        return;
      }

      upcoming.forEach((song, offsetIdx) => {
        const actualIndex = curIndex + 1 + offsetIdx;
        const item = document.createElement('div');
        item.className = 'queue-item';
        item.innerHTML = `
          <img class="queue-thumb" src="${this.escapeHtml(this.safeImgUrl(song.thumbnail))}" alt="Cover" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)">
          <div class="queue-item-info">
            <div class="queue-item-title">${this.escapeHtml(song.title)}</div>
            <div class="queue-item-artist">${this.escapeHtml(song.artist)}</div>
          </div>
          <div class="queue-item-actions">
            <button class="queue-move-btn" data-dir="up" title="Naikkan urutan" ${offsetIdx === 0 ? 'disabled' : ''}>▲</button>
            <button class="queue-move-btn" data-dir="down" title="Turunkan urutan" ${offsetIdx === upcoming.length - 1 ? 'disabled' : ''}>▼</button>
            <button class="queue-move-btn queue-remove-btn" data-dir="remove" title="Hapus dari antrean">×</button>
          </div>
        `;
        item.querySelector('[data-dir="up"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          window.player.moveQueueItem(actualIndex, actualIndex - 1);
        });
        item.querySelector('[data-dir="down"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          window.player.moveQueueItem(actualIndex, actualIndex + 1);
        });
        item.querySelector('[data-dir="remove"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          window.player.removeQueueItem(actualIndex);
        });
        item.addEventListener('click', () => {
          window.player.queueIndex = actualIndex;
          window.player.playSong(song, null);
        });
        upcomingList.appendChild(item);
      });
    }
  }

  // --- Modals Management ---
  initModals() {
    // Mobile QR Modal
    const btnMobileConnect = document.getElementById('btn-mobile-connect');
    const btnTopbarQR = document.getElementById('btn-topbar-qr');
    const closeQRModal = document.getElementById('btn-close-qr-modal');

    const openQR = async () => {
      this.openModal('modal-qr');
      try {
        const res = await fetch(`${window.API_BASE || ''}/api/network-info`);
        if (!res.ok) throw new Error('Gagal memuat QR');
        const data = await res.json();
        const img = document.getElementById('qr-code-img');
        const urlText = document.getElementById('qr-mobile-url');
        if (img) img.src = data.qrCodeDataUrl;
        if (urlText) urlText.textContent = data.mobileUrl;

        const copyBtn = document.getElementById('btn-copy-mobile-url');
        if (copyBtn) {
          copyBtn.onclick = () => {
            navigator.clipboard.writeText(data.mobileUrl);
            this.showToast('Alamat URL disalin ke clipboard!', 'success');
          };
        }
      } catch (e) {
        console.warn('Network info error:', e);
      }
    };

    if (btnMobileConnect) btnMobileConnect.addEventListener('click', openQR);
    if (btnTopbarQR) btnTopbarQR.addEventListener('click', openQR);
    if (closeQRModal) closeQRModal.addEventListener('click', () => this.closeModal('modal-qr'));

    // Visualizer Toggle
    const btnVisualizer = document.getElementById('btn-topbar-visualizer');
    const btnCloseVis = document.getElementById('btn-close-visualizer');
    if (btnVisualizer) {
      btnVisualizer.addEventListener('click', () => {
        if (window.player) {
          if (window.player.visualizerActive) {
            window.player.stopVisualizer();
          } else {
            window.player.startVisualizer();
          }
        }
      });
    }
    if (btnCloseVis) {
      btnCloseVis.addEventListener('click', () => {
        if (window.player) window.player.stopVisualizer();
      });
    }

    // Create Playlist Modal
    const btnCreatePlaylist = document.getElementById('btn-create-playlist');
    const btnLibNewPl = document.getElementById('btn-library-new-playlist');
    const closePlModal = document.getElementById('btn-close-playlist-modal');
    const cancelPlModal = document.getElementById('btn-cancel-create-playlist');
    const confirmPlModal = document.getElementById('btn-confirm-create-playlist');
    const inputPlName = document.getElementById('input-new-playlist-name');

    const openCreatePl = () => {
      if (inputPlName) inputPlName.value = '';
      this.openModal('modal-create-playlist');
      if (inputPlName) inputPlName.focus();
    };

    if (btnCreatePlaylist) btnCreatePlaylist.addEventListener('click', openCreatePl);
    if (btnLibNewPl) btnLibNewPl.addEventListener('click', openCreatePl);
    if (closePlModal) closePlModal.addEventListener('click', () => this.closeModal('modal-create-playlist'));
    if (cancelPlModal) cancelPlModal.addEventListener('click', () => this.closeModal('modal-create-playlist'));

    if (confirmPlModal) {
      confirmPlModal.addEventListener('click', () => {
        const name = inputPlName?.value.trim();
        if (name) {
          window.library.createPlaylist(name);
          this.updateSidebarPlaylists();
          this.updateLibraryView();
          this.closeModal('modal-create-playlist');
          this.showToast(`Playlist "${name}" berhasil dibuat!`, 'success');
        }
      });
    }
    if (inputPlName && confirmPlModal) {
      inputPlName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmPlModal.click();
        }
      });
    }

    // Offline Quick Card & Local Audio Import
    document.getElementById('card-open-offline')?.addEventListener('click', (e) => {
      if (e.target.closest('#btn-play-offline-all')) return;
      this.openOfflineView();
    });
    document.getElementById('btn-play-offline-all')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const tracks = window.library.getOfflineTracks();
      if (tracks.length === 0) {
        this.showToast('Belum ada lagu offline yang tersimpan.');
        return;
      }
      window.player?.playSong(tracks[0], tracks);
    });

    const btnImportAudio = document.getElementById('btn-library-import-audio');
    const inputImportAudio = document.getElementById('file-import-audio-input');
    if (btnImportAudio && inputImportAudio) {
      btnImportAudio.addEventListener('click', () => {
        inputImportAudio.value = '';
        inputImportAudio.click();
      });
      inputImportAudio.addEventListener('change', async (e) => {
        const files = e.target.files;
        if (!files || !files.length) return;
        const imported = await window.library.importLocalAudioFiles(files);
        this.updateLibraryView();
        this.showToast(`${imported.length} audio lokal (FLAC/MP3/WAV) disimpan ke Lagu Offline!`, 'success');
      });
    }

    // Import Playlist from Spotify / YouTube Modal
    const btnImportSidebar = document.getElementById('btn-import-playlist-sidebar');
    const btnImportLibUrl = document.getElementById('btn-library-import-url');
    const closeImportPlModal = document.getElementById('btn-close-import-playlist-modal');
    const cancelImportPlModal = document.getElementById('btn-cancel-import-playlist');
    const confirmImportPlModal = document.getElementById('btn-confirm-import-playlist');
    const inputImportUrl = document.getElementById('input-import-playlist-url');
    const inputImportName = document.getElementById('input-import-playlist-name');
    const importStatusEl = document.getElementById('import-playlist-status');

    const openImportPlModal = () => {
      if (inputImportUrl) inputImportUrl.value = '';
      if (inputImportName) inputImportName.value = '';
      if (importStatusEl) importStatusEl.textContent = '';
      if (confirmImportPlModal) {
        confirmImportPlModal.disabled = false;
        confirmImportPlModal.textContent = 'Impor Sekarang';
      }
      this.openModal('modal-import-playlist');
      if (inputImportUrl) inputImportUrl.focus();
    };

    if (btnImportSidebar) btnImportSidebar.addEventListener('click', openImportPlModal);
    if (btnImportLibUrl) btnImportLibUrl.addEventListener('click', openImportPlModal);
    if (closeImportPlModal) closeImportPlModal.addEventListener('click', () => this.closeModal('modal-import-playlist'));
    if (cancelImportPlModal) cancelImportPlModal.addEventListener('click', () => this.closeModal('modal-import-playlist'));

    if (confirmImportPlModal) {
      confirmImportPlModal.addEventListener('click', async () => {
        const url = inputImportUrl?.value.trim();
        if (!url) {
          if (importStatusEl) importStatusEl.textContent = 'Masukkan link playlist Spotify atau YouTube terlebih dahulu.';
          return;
        }
        confirmImportPlModal.disabled = true;
        confirmImportPlModal.textContent = 'Mengimpor...';
        if (importStatusEl) importStatusEl.textContent = 'Mengambil daftar lagu & mencocokkan stream...';

        try {
          const res = await fetch(`${window.API_BASE || ''}/api/import-playlist`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
          });
          const data = await res.json();
          if (!res.ok || !Array.isArray(data.songs) || data.songs.length === 0) {
            throw new Error(data.error || 'Gagal mengimpor playlist.');
          }

          const customName = inputImportName?.value.trim();
          const finalName = customName || data.title || 'Playlist Impor';
          const pl = window.library.createPlaylist(finalName);
          if (pl) {
            data.songs.forEach(s => window.library.addSongToPlaylist(pl.id, s));
            this.updateSidebarPlaylists();
            this.updateLibraryView();
            this.closeModal('modal-import-playlist');
            this.openPlaylistDetail(pl.id);
            this.showToast(`Berhasil mengimpor ${data.songs.length} lagu ke "${finalName}"!`);
          }
        } catch (err) {
          if (importStatusEl) importStatusEl.textContent = err.message || 'Gagal mengimpor playlist.';
        } finally {
          confirmImportPlModal.disabled = false;
          confirmImportPlModal.textContent = 'Impor Sekarang';
        }
      });
    }

    if (confirmImportPlModal && inputImportUrl) {
      inputImportUrl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmImportPlModal.click();
        }
      });
    }

    // Quick Theme Picker Modal & Mobile Track Menu Modal
    const btnTopbarTheme = document.getElementById('btn-topbar-theme');
    const closeThemeModal = document.getElementById('btn-close-theme-modal');
    if (btnTopbarTheme) {
      btnTopbarTheme.addEventListener('click', () => {
        const activeTheme = this.getActiveTheme();
        document.querySelectorAll('.theme-preview-card').forEach(c => {
          c.classList.toggle('active', c.dataset.themeOpt === activeTheme);
        });
        this.openModal('modal-theme-picker');
      });
    }
    if (closeThemeModal) {
      closeThemeModal.addEventListener('click', () => this.closeModal('modal-theme-picker'));
    }

    document.getElementById('btn-open-custom-studio')?.addEventListener('click', () => {
      if (this.isMobileDevice()) {
        this.showToast('Fitur Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.', 'info');
        return;
      }
      this.closeModal('modal-theme-picker');
      this.applyTheme('custom', true);
      this.syncCustomThemeStudioUI();
      this.openModal('modal-custom-theme');
    });
    document.getElementById('btn-close-custom-theme')?.addEventListener('click', () => this.closeModal('modal-custom-theme'));
    document.getElementById('btn-cw-done')?.addEventListener('click', () => this.closeModal('modal-custom-theme'));

    document.getElementById('btn-close-track-menu')?.addEventListener('click', () => this.closeModal('modal-track-menu'));
    document.getElementById('tm-add-playlist')?.addEventListener('click', () => {
      const cur = window.player?.currentSong;
      this.closeModal('modal-track-menu');
      if (cur) this.openAddToPlaylistModal(cur);
    });
    document.getElementById('tm-open-artist')?.addEventListener('click', () => {
      const artist = window.player?.currentSong?.artist;
      this.closeModal('modal-track-menu');
      if (artist) {
        document.getElementById('fullscreen-player-modal')?.classList.remove('open');
        document.body.classList.remove('fullscreen-open');
        this.openArtistView(artist);
      }
    });
    document.getElementById('tm-download')?.addEventListener('click', () => {
      const cur = window.player?.currentSong;
      this.closeModal('modal-track-menu');
      if (cur) this.downloadSong(cur);
    });
    document.getElementById('tm-share')?.addEventListener('click', () => {
      const cur = window.player?.currentSong;
      this.closeModal('modal-track-menu');
      if (cur) this.openShareModal(cur);
    });
    document.getElementById('tm-open-fx')?.addEventListener('click', () => {
      this.closeModal('modal-track-menu');
      document.getElementById('btn-equalizer-modal')?.click();
    });

    // Clear Listening History button
    document.getElementById('btn-clear-history')?.addEventListener('click', () => {
      if (window.library.getHistory().length === 0) {
        this.showToast('Riwayat putar sudah kosong.');
        return;
      }
      if (confirm(window.i18n?.tr ? window.i18n.tr('Bersihkan semua riwayat lagu yang baru diputar?', 'Clear all recently played history?') : 'Bersihkan semua riwayat lagu yang baru diputar?')) {
        window.library.clearHistory();
        this.updateLibraryView();
        this.showToast('Riwayat putar dibersihkan.');
      }
    });

    // Backdrop click & Escape key to close any open modal
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
      }
    });

    // Add To Playlist Modal close
    const closeAddModal = document.getElementById('btn-close-add-modal');
    if (closeAddModal) {
      closeAddModal.addEventListener('click', () => this.closeModal('modal-add-to-playlist'));
    }

    // Equalizer & Audio FX Modal
    const btnOpenEQ = document.getElementById('btn-equalizer-modal');
    const btnOpenFsFX = document.getElementById('fs-fx-btn');
    const closeEQ = document.getElementById('btn-close-eq-modal');

    const syncFXUI = () => {
      const fx = window.player?.fxState;
      if (!fx) return;
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
      };
      const setText = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      const setCheck = (id, checked) => {
        const el = document.getElementById(id);
        if (el) el.checked = !!checked;
      };

      setVal('fx-speed', fx.speed);
      setText('fx-val-speed', `${Number(fx.speed).toFixed(2)}x`);
      setVal('fx-pitch', fx.pitch);
      const pNum = Number(fx.pitch) || 0;
      const pStr = pNum === 0 ? '0 st' : `${pNum > 0 ? '+' : ''}${Number.isInteger(pNum) ? pNum : pNum.toFixed(1)} st`;
      setText('fx-val-pitch', pStr);

      const linkBtn = document.getElementById('btn-link-speed-pitch');
      if (linkBtn) linkBtn.classList.toggle('active', !!fx.linkSpeedPitch);

      setVal('fx-reverb', fx.reverb);
      setText('fx-val-reverb', `${fx.reverb}%`);
      setVal('fx-decay', fx.reverbDecay);
      setText('fx-val-decay', `${Number(fx.reverbDecay).toFixed(1)}s`);
      setVal('fx-bass', fx.bassBoost);
      setText('fx-val-bass', `${fx.bassBoost > 0 ? '+' : ''}${fx.bassBoost} dB`);
      setVal('fx-treble', fx.trebleBoost);
      setText('fx-val-treble', `${fx.trebleBoost > 0 ? '+' : ''}${fx.trebleBoost} dB`);
      setVal('fx-lowpass', fx.lowpass);
      setText('fx-val-lowpass', fx.lowpass >= 19500 ? 'Off' : `${fx.lowpass} Hz`);

      setCheck('fx-link-pitch', fx.linkSpeedPitch);
      setCheck('fx-8d', fx.spatial8d);
      setCheck('fx-ambient-bg', fx.ambientBg);
      setCheck('fx-lossless', fx.lossless);
      setCheck('fx-normalize', fx.normalize);
      setCheck('fx-skip-silence', fx.skipSilence);

      const bands = window.player?.customEqBands || [0, 0, 0, 0, 0];
      document.querySelectorAll('.eq-band-slider').forEach((sl) => {
        const idx = parseInt(sl.dataset.band, 10);
        const val = bands[idx] || 0;
        sl.value = val;
        const badge = document.getElementById(`eq-val-${idx}`);
        if (badge) badge.textContent = `${val > 0 ? '+' : ''}${val} dB`;
      });
      const activeTheme = this.getActiveTheme();
      document.querySelectorAll('.fx-theme-opt, .theme-preview-card').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.themeOpt === activeTheme);
      });

      document.querySelectorAll('.fx-preset-chip').forEach(c => {
        c.classList.toggle('active', c.dataset.fxPreset === fx.fxPreset);
      });
      const curEq = window.library?.getSettings()?.eqPreset || 'flat';
      document.querySelectorAll('.eq-preset-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.preset === curEq);
      });
      syncCrossfadeUI();
    };
    this.syncFXControls = syncFXUI;

    const openFXModal = () => {
      syncFXUI();
      this.openModal('modal-equalizer');
    };

    if (btnOpenEQ) btnOpenEQ.addEventListener('click', openFXModal);
    if (btnOpenFsFX) btnOpenFsFX.addEventListener('click', openFXModal);
    if (closeEQ) closeEQ.addEventListener('click', () => this.closeModal('modal-equalizer'));

    // FX Tabs
    document.querySelectorAll('.fx-tab-btn').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const target = e.currentTarget.dataset.fxTab;
        document.querySelectorAll('.fx-tab-btn').forEach(t => t.classList.toggle('active', t.dataset.fxTab === target));
        document.getElementById('fx-panel-fx')?.classList.toggle('active', target === 'fx');
        document.getElementById('fx-panel-eq')?.classList.toggle('active', target === 'eq');
      });
    });

    // FX Presets
    document.querySelectorAll('.fx-preset-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        const preset = e.currentTarget.dataset.fxPreset;
        if (window.player) {
          window.player.applyFXPreset(preset);
          syncFXUI();
          this.showToast(`Efek Suara: ${e.currentTarget.textContent}`);
        }
      });
    });

    // FX Sliders
    const bindSlider = (id, key, parseFn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        if (!window.player) return;
        window.player.setAudioFX({ [key]: parseFn(e.target.value), fxPreset: 'custom' });
        syncFXUI();
      });
    };
    bindSlider('fx-speed', 'speed', parseFloat);
    bindSlider('fx-pitch', 'pitch', parseFloat);
    bindSlider('fx-reverb', 'reverb', (v) => parseInt(v, 10));
    bindSlider('fx-decay', 'reverbDecay', parseFloat);
    bindSlider('fx-bass', 'bassBoost', (v) => parseInt(v, 10));
    bindSlider('fx-treble', 'trebleBoost', (v) => parseInt(v, 10));
    bindSlider('fx-lowpass', 'lowpass', (v) => parseInt(v, 10));

    // Link Speed <-> Pitch button & checkbox
    document.getElementById('btn-link-speed-pitch')?.addEventListener('click', () => {
      if (!window.player) return;
      const next = !window.player.fxState.linkSpeedPitch;
      window.player.setAudioFX({ linkSpeedPitch: next, fxPreset: 'custom' });
      syncFXUI();
      this.showToast(next ? 'Speed & Pitch terhubung (Mode Vinyl).' : 'Speed & Pitch terpisah.');
    });

    // FX Toggles
    document.getElementById('fx-link-pitch')?.addEventListener('change', (e) => {
      if (!window.player) return;
      window.player.setAudioFX({ linkSpeedPitch: e.target.checked, fxPreset: 'custom' });
      syncFXUI();
    });
    document.getElementById('fx-8d')?.addEventListener('change', (e) => {
      if (!window.player) return;
      window.player.setAudioFX({ spatial8d: e.target.checked, fxPreset: 'custom' });
      syncFXUI();
    });
    document.getElementById('fx-ambient-bg')?.addEventListener('change', (e) => {
      if (!window.player) return;
      window.player.setAudioFX({ ambientBg: e.target.checked });
      window.player._lastAmbientThumb = null;
      window.player.updateAmbientAlbumTheme(window.player.currentSong?.thumbnail || '');
    });
    document.getElementById('fx-lossless')?.addEventListener('change', (e) => {
      if (!window.player) return;
      window.player.toggleLossless(e.target.checked);
      this.showToast(
        e.target.checked
          ? 'Mode Lossless Audio aktif (prioritas bitrate tertinggi).'
          : 'Mode Lossless Audio dimatikan.',
        'success'
      );
    });
    document.getElementById('fx-normalize')?.addEventListener('change', (e) => {
      if (!window.player) return;
      window.player.setNormalize(e.target.checked);
      this.showToast(e.target.checked ? 'Normalisasi volume aktif.' : 'Normalisasi volume dimatikan.');
    });
    document.getElementById('fx-skip-silence')?.addEventListener('change', (e) => {
      if (!window.player) return;
      window.player.setSkipSilence(e.target.checked);
      this.showToast(e.target.checked ? 'Auto-Skip bagian hening aktif.' : 'Auto-Skip bagian hening dimatikan.');
    });

    // 5-Band Custom EQ Sliders & Reset
    document.querySelectorAll('.eq-band-slider').forEach((sl) => {
      sl.addEventListener('input', (e) => {
        const idx = parseInt(e.currentTarget.dataset.band, 10);
        const val = parseInt(e.currentTarget.value, 10);
        window.player?.setEQBandGain(idx, val);
        const badge = document.getElementById(`eq-val-${idx}`);
        if (badge) badge.textContent = `${val > 0 ? '+' : ''}${val} dB`;
      });
    });
    document.getElementById('btn-reset-eq')?.addEventListener('click', () => {
      window.player?.resetCustomEQ();
      syncFXUI();
      this.showToast('Equalizer 5-Band direset ke 0 dB.');
    });

    // Language Switcher (ID / EN)
    document.getElementById('btn-lang-toggle')?.addEventListener('click', () => {
      if (!window.i18n) return;
      const next = window.i18n.getLang() === 'id' ? 'en' : 'id';
      window.i18n.setLang(next);
      this.showToast(next === 'en' ? 'Language switched to English' : 'Bahasa diubah ke Indonesia', 'success');
    });
    document.querySelectorAll('.fx-theme-opt, .theme-preview-card').forEach(opt => {
      opt.addEventListener('click', (e) => {
        const chosen = e.currentTarget.dataset.themeOpt;
        this.applyTheme(chosen, true);
        const names = {
          default: 'Tema Default aktif.',
          'oled-black': 'Tema True OLED aktif!',
          'liquid-glass': 'Tema Liquid Glass aktif!',
          material: 'Tema Material You aktif!',
          comic: 'Tema Komik Pop-Art aktif!',
          custom: 'Tema Custom Wallpaper aktif!'
        };
        this.showToast(names[chosen] || 'Tema diperbarui.');
      });
    });

    // Crossfade selector
    const syncCrossfadeUI = () => {
      const cur = window.player?.crossfadeSeconds || 0;
      document.querySelectorAll('.fx-crossfade-opt').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.crossfade) === cur);
      });
    };
    syncCrossfadeUI();
    document.querySelectorAll('.fx-crossfade-opt').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const sec = Number(e.currentTarget.dataset.crossfade) || 0;
        window.player?.setCrossfade(sec);
        syncCrossfadeUI();
        this.showToast(sec > 0 ? `Crossfade diatur ke ${sec} detik.` : 'Crossfade dimatikan.');
      });
    });

    // Clickable artist name on player bar, fullscreen player & soundcard
    ['player-artist', 'fs-artist', 'soundcard-track-artist'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('artist-link');
        el.title = 'Lihat halaman artis';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const artist = window.player?.currentSong?.artist;
          if (artist) {
            document.getElementById('fullscreen-player-modal')?.classList.remove('open');
            document.body.classList.remove('fullscreen-open');
            this.openArtistView(artist);
          }
        });
      }
    });

    // Reset FX
    document.getElementById('btn-reset-fx')?.addEventListener('click', () => {
      if (!window.player) return;
      window.player.resetAudioFX();
      syncFXUI();
      this.showToast('Semua efek suara direset ke Normal.');
    });

    document.querySelectorAll('.eq-preset-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const preset = e.currentTarget.dataset.preset;
        document.querySelectorAll('.eq-preset-btn').forEach(b => b.classList.toggle('active', b.dataset.preset === preset));
        document.querySelectorAll('.eq-pill').forEach(p => p.classList.toggle('active', p.dataset.preset === preset));
        if (window.player) {
          window.player.setEqualizerPreset(preset);
          syncFXUI();
          this.showToast(`Preset Equalizer: ${preset.toUpperCase()}`);
        }
      });
    });

    // Sleep Timer Modal
    const btnOpenSleep = document.getElementById('btn-sleep-timer-modal');
    const closeSleep = document.getElementById('btn-close-sleep-modal');
    if (btnOpenSleep) {
      btnOpenSleep.addEventListener('click', () => {
        window.player?.updateSleepTimerUI();
        this.openModal('modal-sleep-timer');
      });
    }
    if (closeSleep) {
      closeSleep.addEventListener('click', () => this.closeModal('modal-sleep-timer'));
    }

    document.querySelectorAll('.sleep-opt-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const min = e.currentTarget.dataset.minutes;
        if (window.player) {
          if (min === 'end-of-track') {
            window.player.setStopAfterTrack();
          } else {
            window.player.setSleepTimer(parseInt(min, 10));
          }
        }
        this.closeModal('modal-sleep-timer');
      });
    });

    // Library Export / Import
    const btnExport = document.getElementById('btn-export-library');
    const btnImport = document.getElementById('btn-import-library');
    const fileInput = document.getElementById('file-import-input');

    if (btnExport) {
      btnExport.addEventListener('click', () => {
        window.library.exportLibrary();
        this.showToast('Cadangan playlist berhasil diekspor!', 'success');
      });
    }

    if (btnImport && fileInput) {
      btnImport.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          const result = window.library.importLibrary(evt.target.result);
          if (result) {
            this.updateSidebarPlaylists();
            this.updateLibraryView();
            const parts = [];
            if (result.likedAdded) parts.push(`+${result.likedAdded} disukai`);
            if (result.playlistsAdded) parts.push(`+${result.playlistsAdded} playlist`);
            if (result.songsAdded) parts.push(`+${result.songsAdded} lagu`);
            const detail = parts.length ? ` (${parts.join(', ')})` : ' (sudah sinkron)';
            this.showToast(`Backup berhasil dipulihkan${detail}!`, 'success');
          } else {
            this.showToast('Gagal mengimpor file. Format tidak valid.', 'error');
          }
          fileInput.value = '';
        };
        reader.readAsText(file);
      });
    }
  }

  async downloadSong(song) {
    if (!song || !song.id) return;
    if (window.library?.isOfflineSaved?.(song.id)) {
      const entry = await window.library.getOfflineTrackBlob(song.id);
      if (entry && entry.blob) {
        const ext = (entry.mimeType || '').includes('flac') ? 'flac'
          : ((entry.mimeType || '').includes('wav') ? 'wav'
          : ((entry.mimeType || '').includes('mpeg') ? 'mp3'
          : ((entry.mimeType || '').includes('webm') ? 'webm' : 'm4a')));
        const url = URL.createObjectURL(entry.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${song.artist ? song.artist + ' - ' : ''}${song.title || song.id}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        this.showToast(`Mengekspor file offline: ${song.title}`, 'success');
        return;
      }
    }

    const quality = window.player?.fxState?.lossless ? 'lossless' : 'standard';
    this.showToast(`Menyimpan "${song.title}" untuk putar offline...`, 'info');
    try {
      await window.library.downloadTrackOffline(song, quality);
      this.updateLibraryView();
      document.querySelectorAll(`.track-row[data-id="${CSS.escape(song.id)}"] .btn-row-download`).forEach(btn => {
        btn.classList.add('saved');
        btn.title = 'Tersimpan Offline (klik untuk ekspor file)';
      });
      if (window.player?.currentSong?.id === song.id) {
        window.player.updateQualityBadge(song);
      }
      this.showToast(`"${song.title}" siap diputar offline & masuk playlist!`, 'success');
    } catch (err) {
      console.error(err);
      this.showToast('Gagal menyimpan lagu offline. Periksa koneksi internet.', 'error');
    }
  }

  async openArtistView(artistName) {
    if (!artistName) return;
    this.switchView('artist');

    const titleEl = document.getElementById('artist-detail-name');
    const countEl = document.getElementById('artist-detail-count');
    const coverEl = document.getElementById('artist-detail-cover');
    const listEl = document.getElementById('artist-detail-tracklist');

    if (titleEl) titleEl.textContent = artistName;
    if (countEl) countEl.textContent = 'Memuat lagu...';
    if (listEl) listEl.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><span>Mencari lagu artis...</span></div>';

    try {
      const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
      const res = await fetch(`${apiBase}/api/artist?name=${encodeURIComponent(artistName)}`, { signal: AbortSignal.timeout(12000) });
      const data = await res.json();
      const tracks = Array.isArray(data?.tracks) ? data.tracks : [];

      if (countEl) countEl.textContent = `${tracks.length} lagu`;
      if (coverEl && data.thumbnail) {
        const safeThumb = this.escapeHtml(this.safeImgUrl(data.thumbnail));
        coverEl.innerHTML = `<img src="${safeThumb}" alt="${this.escapeHtml(artistName)}" referrerpolicy="no-referrer" onerror="window.miraveImgFallback(this)" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;">`;
      }

      if (listEl) {
        listEl.innerHTML = '';
        if (tracks.length === 0) {
          listEl.innerHTML = '<p class="empty-text">Tidak ditemukan lagu untuk artis ini.</p>';
        } else {
          this.renderTrackRows(listEl, tracks, tracks);
        }
      }

      const playAllBtn = document.getElementById('btn-artist-play-all');
      if (playAllBtn) {
        playAllBtn.onclick = () => {
          if (tracks.length > 0 && window.player) {
            window.player.playSong(tracks[0], tracks);
          }
        };
      }
      const shuffleBtn = document.getElementById('btn-artist-shuffle');
      if (shuffleBtn) {
        shuffleBtn.onclick = () => {
          if (tracks.length > 0 && window.player) {
            const copy = [...tracks];
            for (let i = copy.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            window.player.playSong(copy[0], copy);
          }
        };
      }
    } catch (err) {
      if (countEl) countEl.textContent = '0 lagu';
      if (listEl) listEl.innerHTML = '<p class="empty-text">Gagal memuat lagu artis.</p>';
    }
  }

  openAddToPlaylistModal(song, currentPlaylistId = null) {
    const modal = document.getElementById('modal-add-to-playlist');
    const container = document.getElementById('modal-playlist-options');
    if (!modal || !container) return;

    container.innerHTML = '';
    const playlists = window.library.getPlaylists();

    if (currentPlaylistId) {
      const delItem = document.createElement('div');
      delItem.className = 'modal-playlist-item-btn';
      delItem.style.color = '#e91429';
      delItem.textContent = 'Hapus dari Playlist Ini';
      delItem.addEventListener('click', () => {
        window.library.removeSongFromPlaylist(currentPlaylistId, song.id);
        this.closeModal('modal-add-to-playlist');
        this.openPlaylistDetail(currentPlaylistId);
        this.showToast('Lagu dihapus dari playlist.');
      });
      container.appendChild(delItem);
    }

    if (playlists.length === 0) {
      container.innerHTML += '<p class="empty-text">Belum ada playlist kustom. Buat playlist baru terlebih dahulu!</p>';
    } else {
      playlists.forEach(pl => {
        const item = document.createElement('div');
        item.className = 'modal-playlist-item-btn';
        item.textContent = `${pl.name} (${pl.songs.length} lagu)`;
        item.addEventListener('click', () => {
          const added = window.library.addSongToPlaylist(pl.id, song);
          this.closeModal('modal-add-to-playlist');
          if (added) {
            this.showToast(`Ditambahkan ke playlist "${pl.name}"`, 'success');
          } else {
            this.showToast(`Lagu sudah ada di "${pl.name}"`);
          }
        });
        container.appendChild(item);
      });
    }

    this.openModal('modal-add-to-playlist');
  }

  initBackHandler() {
    this._handlingPop = false;
    try {
      if (!window.history.state?.miraveRoot) {
        window.history.replaceState({ miraveRoot: true }, '');
      }
    } catch {}

    window.miraveHandleBack = () => {
      const openModal = document.querySelector('.modal-backdrop.open');
      if (openModal) {
        openModal.classList.remove('open');
        return true;
      }
      if (document.body.classList.contains('apple-zoom-open')) {
        document.getElementById('btn-apple-zoom-close')?.click() || document.getElementById('btn-zoom-apple-music')?.click();
        return true;
      }
      const appLayout = document.getElementById('app');
      if (appLayout?.classList.contains('drawer-open')) {
        this._closeDrawer?.();
        return true;
      }
      const fsModal = document.getElementById('fullscreen-player-modal');
      if (fsModal?.classList.contains('open')) {
        document.getElementById('btn-fs-dismiss')?.click();
        return true;
      }
      if (this.historyPos > 0) {
        this.historyPos--;
        this.switchView(this.viewHistory[this.historyPos], false);
        return true;
      }
      if (this.currentView !== 'home') {
        this.switchView('home', false);
        return true;
      }
      return false;
    };

    window.addEventListener('popstate', () => {
      this._handlingPop = true;
      try {
        window.miraveHandleBack();
      } finally {
        setTimeout(() => { this._handlingPop = false; }, 50);
      }
    });
  }

  pushBackState() {
    if (this._handlingPop) return;
    try {
      window.history.pushState({ miraveNav: true }, '');
    } catch {}
  }

  openModal(id) {
    if (id === 'modal-custom-theme' && this.isMobileDevice()) {
      this.showToast('Fitur Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.', 'info');
      return;
    }
    const modal = document.getElementById(id);
    if (modal) {
      if (!modal.classList.contains('open')) this.pushBackState();
      modal.classList.add('open');
    }
  }

  closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('open');
  }

  openShareModal(song) {
    if (!song) return;
    const modal = document.getElementById('modal-share');
    if (!modal) return;
    const art = document.getElementById('share-card-art');
    const titleEl = document.getElementById('share-card-title');
    const artistEl = document.getElementById('share-card-artist');
    const urlEl = document.getElementById('share-card-url');
    const btnCopyLink = document.getElementById('btn-share-copy-link');
    const btnCopyInfo = document.getElementById('btn-share-copy-info');
    const btnWa = document.getElementById('btn-share-whatsapp');
    const btnX = document.getElementById('btn-share-x');
    const btnNative = document.getElementById('btn-share-native');

    const baseOrigin = window.location.origin.startsWith('http') ? window.location.origin : 'https://mirave-music.vercel.app';
    const shareUrl = `${baseOrigin}/?q=${encodeURIComponent(`${song.artist || ''} ${song.title || ''}`.trim())}`;
    const tr = window.i18n?.tr ? window.i18n.tr : (id) => id;
    const shareText = `${song.title || 'Unknown'} — ${song.artist || 'Unknown'} • ${tr('Dengarkan di Mirave', 'Listen on Mirave')}`;

    if (art) art.src = song.thumbnail || 'icons/cover-placeholder.svg';
    if (titleEl) titleEl.textContent = song.title || '-';
    if (artistEl) artistEl.textContent = song.artist || '-';
    if (urlEl) urlEl.textContent = shareUrl;

    if (btnWa) btnWa.href = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
    if (btnX) btnX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;

    if (btnCopyLink) {
      btnCopyLink.onclick = () => {
        navigator.clipboard?.writeText(shareUrl)
          .then(() => this.showToast('Link lagu disalin ke clipboard!', 'success'))
          .catch(() => this.showToast(shareUrl));
      };
    }
    if (btnCopyInfo) {
      btnCopyInfo.onclick = () => {
        navigator.clipboard?.writeText(`${shareText}\n${shareUrl}`)
          .then(() => this.showToast('Info lagu disalin ke clipboard!', 'success'))
          .catch(() => this.showToast(shareText));
      };
    }
    if (btnNative) {
      if (navigator.share) {
        btnNative.style.display = 'inline-flex';
        btnNative.onclick = () => {
          navigator.share({ title: song.title, text: shareText, url: shareUrl }).catch(() => {});
        };
      } else {
        btnNative.style.display = 'none';
      }
    }
    document.getElementById('btn-close-share-modal')?.addEventListener('click', () => this.closeModal('modal-share'), { once: true });
    this.openModal('modal-share');
  }

  // --- Toast Notification ---
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
    toast.textContent = window.i18n?.translateText ? window.i18n.translateText(message) : message;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 2800);
  }
  compressPlaylistImage(file, maxSize = 512) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // --- Custom Theme & Wallpaper Studio ---
  applyCustomThemeVars(cfg) {
    if (!cfg) return;
    const root = document.documentElement;
    root.style.setProperty('--cw-blur', `${cfg.blur ?? 18}px`);
    root.style.setProperty('--cw-opacity', `${((cfg.opacity ?? 45) / 100).toFixed(2)}`);
    root.style.setProperty('--cw-brightness', `${((cfg.brightness ?? 85) / 100).toFixed(2)}`);
    root.style.setProperty('--cw-saturate', `${((cfg.saturate ?? 115) / 100).toFixed(2)}`);
    root.style.setProperty('--cw-radius', `${cfg.radius ?? 18}px`);

    const hex = (cfg.accent || '#38bdf8').replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hex)) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      root.style.setProperty('--cw-accent', `#${hex}`);
      root.style.setProperty('--cw-accent-rgb', `${r}, ${g}, ${b}`);
    }
    document.body.classList.toggle('cw-sync-album', cfg.syncAlbum === true && cfg.syncWallpaper === false);
  }

  applyCustomWallpaperMedia(type, srcUrl) {
    const imgEl = document.getElementById('custom-wallpaper-img');
    const vidEl = document.getElementById('custom-wallpaper-video');
    if (!imgEl || !vidEl) return;

    if (this._cwObjectUrl) {
      URL.revokeObjectURL(this._cwObjectUrl);
      this._cwObjectUrl = null;
    }

    if (!type || type === 'none' || !srcUrl) {
      imgEl.style.display = 'none';
      imgEl.removeAttribute('src');
      vidEl.style.display = 'none';
      vidEl.pause();
      vidEl.removeAttribute('src');
      return;
    }

    if (srcUrl.startsWith('blob:')) {
      this._cwObjectUrl = srcUrl;
    }

    if (type.startsWith('video')) {
      imgEl.style.display = 'none';
      imgEl.removeAttribute('src');
      vidEl.crossOrigin = srcUrl.startsWith('http') ? 'anonymous' : null;
      vidEl.onloadeddata = () => this.extractWallpaperAccent(vidEl);
      vidEl.src = srcUrl;
      vidEl.style.display = 'block';
      if (this.getActiveTheme() === 'custom') {
        vidEl.play().catch(() => {});
      }
    } else {
      vidEl.style.display = 'none';
      vidEl.pause();
      vidEl.removeAttribute('src');
      imgEl.crossOrigin = srcUrl.startsWith('http') ? 'anonymous' : null;
      imgEl.onload = () => this.extractWallpaperAccent(imgEl);
      imgEl.onerror = () => {
        // Retry without crossOrigin in case external host blocks CORS
        if (imgEl.crossOrigin) {
          imgEl.crossOrigin = null;
          imgEl.src = srcUrl;
        }
      };
      imgEl.src = srcUrl;
      imgEl.style.display = 'block';
    }
  }

  extractWallpaperAccent(mediaEl) {
    const cfg = window.library?.getCustomThemeSettings();
    if (!cfg || cfg.syncWallpaper === false || !mediaEl) return;
    try {
      const canvas = document.createElement('canvas');
      const size = 32;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(mediaEl, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const lum = (max + min) / 2;
        if (lum < 25 || lum > 240) continue;
        const sat = max === min ? 0 : (max - min) / (lum > 127 ? (510 - max - min) : (max + min));
        if (sat < 0.08) continue;

        const qr = Math.round(r / 24) * 24;
        const qg = Math.round(g / 24) * 24;
        const qb = Math.round(b / 24) * 24;
        const key = `${qr},${qg},${qb}`;

        const weight = 1 + sat * 4.0;
        const entry = buckets.get(key) || { r: 0, g: 0, b: 0, weight: 0, count: 0 };
        entry.r += r;
        entry.g += g;
        entry.b += b;
        entry.weight += weight;
        entry.count += 1;
        buckets.set(key, entry);
      }

      if (buckets.size > 0) {
        const sorted = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
        const top = sorted[0];
        const avgR = Math.round(top.r / top.count);
        const avgG = Math.round(top.g / top.count);
        const avgB = Math.round(top.b / top.count);

        // Boost gently so dominant accent stays vivid and readable on dark glass
        const maxC = Math.max(avgR, avgG, avgB, 1);
        const scale = maxC < 155 ? 225 / maxC : Math.min(1.25, 240 / maxC);
        const r = Math.min(255, Math.round(avgR * scale));
        const g = Math.min(255, Math.round(avgG * scale));
        const b = Math.min(255, Math.round(avgB * scale));
        const toHex = (n) => n.toString(16).padStart(2, '0');
        const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;

        const next = window.library.updateCustomThemeSettings({ accent: hex });
        this.applyCustomThemeVars(next);
        const picker = document.getElementById('cw-accent');
        if (picker) picker.value = hex;
      }
    } catch {
      // Ignore CORS-tainted canvas errors on external URLs
    }
  }

  syncCustomThemeStudioUI() {
    const cfg = window.library?.getCustomThemeSettings();
    if (!cfg) return;
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setVal('cw-blur', cfg.blur ?? 18);
    setTxt('cw-val-blur', `${cfg.blur ?? 18}px`);
    setVal('cw-opacity', cfg.opacity ?? 45);
    setTxt('cw-val-opacity', `${cfg.opacity ?? 45}%`);
    setVal('cw-brightness', cfg.brightness ?? 85);
    setTxt('cw-val-brightness', `${cfg.brightness ?? 85}%`);
    setVal('cw-saturate', cfg.saturate ?? 115);
    setTxt('cw-val-saturate', `${cfg.saturate ?? 115}%`);
    setVal('cw-radius', cfg.radius ?? 18);
    setTxt('cw-val-radius', `${cfg.radius ?? 18}px`);
    setVal('cw-accent', cfg.accent || '#38bdf8');
    const syncWpCb = document.getElementById('cw-sync-wallpaper');
    if (syncWpCb) syncWpCb.checked = cfg.syncWallpaper !== false;
    const syncCb = document.getElementById('cw-sync-album');
    if (syncCb) syncCb.checked = cfg.syncAlbum === true && cfg.syncWallpaper === false;

    const statusEl = document.getElementById('cw-wallpaper-status');
    if (statusEl) {
      if (!cfg.wallpaperType || cfg.wallpaperType === 'none') {
        statusEl.textContent = 'Belum ada wallpaper terpasang (menggunakan gradien default).';
      } else {
        const kind = cfg.wallpaperType.startsWith('video') ? 'Live Video' : 'Gambar/GIF';
        statusEl.textContent = `Aktif (${kind}): ${cfg.wallpaperName || cfg.wallpaperUrl || 'Tersimpan lokal'}`;
      }
    }
  }

  async initCustomThemeStudio() {
    if (this._cwStudioInitialized) return;
    this._cwStudioInitialized = true;

    const mobile = this.isMobileDevice();
    document.body.classList.toggle('is-mobile-device', mobile);
    if (mobile) {
      const customCard = document.querySelector('.theme-preview-card[data-theme-opt="custom"]');
      if (customCard) {
        customCard.style.display = 'none';
      }
      const studioRow = document.querySelector('.custom-studio-launch-row');
      if (studioRow) {
        studioRow.style.display = 'none';
      }
      return;
    }

    const cfg = window.library?.getCustomThemeSettings() || {
      blur: 18, opacity: 45, brightness: 85, saturate: 115, radius: 18,
      accent: '#38bdf8', syncWallpaper: true, syncAlbum: false, wallpaperType: 'none', wallpaperUrl: '', wallpaperName: ''
    };
    this.applyCustomThemeVars(cfg);

    if (cfg.wallpaperType === 'image-blob' || cfg.wallpaperType === 'video-blob') {
      try {
        const blob = await window.library?.loadCustomWallpaperBlob();
        if (blob) {
          const url = URL.createObjectURL(blob);
          this.applyCustomWallpaperMedia(cfg.wallpaperType, url);
        }
      } catch {}
    } else if (cfg.wallpaperType === 'image-url' || cfg.wallpaperType === 'video-url') {
      this.applyCustomWallpaperMedia(cfg.wallpaperType, cfg.wallpaperUrl);
    }

    const bindCwSlider = (id, key, suffix, parseFn = (v) => parseInt(v, 10)) => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        const val = parseFn(e.target.value);
        const next = window.library?.updateCustomThemeSettings({ [key]: val }) || { ...cfg, [key]: val };
        this.applyCustomThemeVars(next);
        const badge = document.getElementById(id.replace('cw-', 'cw-val-'));
        if (badge) badge.textContent = `${val}${suffix}`;
        if (this.getActiveTheme() !== 'custom') this.applyTheme('custom', true);
      });
    };

    bindCwSlider('cw-blur', 'blur', 'px');
    bindCwSlider('cw-opacity', 'opacity', '%');
    bindCwSlider('cw-brightness', 'brightness', '%');
    bindCwSlider('cw-saturate', 'saturate', '%');
    bindCwSlider('cw-radius', 'radius', 'px');

    document.getElementById('cw-accent')?.addEventListener('input', (e) => {
      const next = window.library?.updateCustomThemeSettings({ accent: e.target.value, syncWallpaper: false });
      this.applyCustomThemeVars(next);
      const syncWpCb = document.getElementById('cw-sync-wallpaper');
      if (syncWpCb) syncWpCb.checked = false;
      if (this.getActiveTheme() !== 'custom') this.applyTheme('custom', true);
    });

    document.getElementById('cw-sync-wallpaper')?.addEventListener('change', (e) => {
      const checked = e.target.checked;
      const patch = checked ? { syncWallpaper: true, syncAlbum: false } : { syncWallpaper: false };
      const next = window.library?.updateCustomThemeSettings(patch);
      this.applyCustomThemeVars(next);
      if (checked) {
        const syncAlbumCb = document.getElementById('cw-sync-album');
        if (syncAlbumCb) syncAlbumCb.checked = false;
        const vidEl = document.getElementById('custom-wallpaper-video');
        const imgEl = document.getElementById('custom-wallpaper-img');
        if (vidEl && vidEl.style.display !== 'none' && vidEl.readyState >= 2) {
          this.extractWallpaperAccent(vidEl);
        } else if (imgEl && imgEl.style.display !== 'none' && imgEl.complete) {
          this.extractWallpaperAccent(imgEl);
        }
      }
    });

    document.getElementById('cw-sync-album')?.addEventListener('change', (e) => {
      const checked = e.target.checked;
      const patch = checked ? { syncAlbum: true, syncWallpaper: false } : { syncAlbum: false };
      const next = window.library?.updateCustomThemeSettings(patch);
      this.applyCustomThemeVars(next);
      if (checked) {
        const syncWpCb = document.getElementById('cw-sync-wallpaper');
        if (syncWpCb) syncWpCb.checked = false;
      }
    });

    const imgInput = document.getElementById('input-cw-img');
    const vidInput = document.getElementById('input-cw-vid');
    document.getElementById('btn-cw-upload-img')?.addEventListener('click', () => imgInput?.click());
    document.getElementById('btn-cw-upload-vid')?.addEventListener('click', () => vidInput?.click());

    const handleFileUpload = async (file, kind) => {
      if (!file) return;
      const url = URL.createObjectURL(file);
      const wpType = kind === 'video' ? 'video-blob' : 'image-blob';
      this.applyCustomWallpaperMedia(wpType, url);
      this.applyTheme('custom', true);
      window.library?.updateCustomThemeSettings({ wallpaperType: wpType, wallpaperUrl: '', wallpaperName: file.name });
      this.syncCustomThemeStudioUI();
      try {
        await window.library?.saveCustomWallpaperBlob(file);
        this.showToast(`Wallpaper ${kind === 'video' ? 'Live Video' : 'Gambar'} diterapkan!`, 'success');
      } catch (err) {
        console.warn('IndexedDB save warning:', err);
        this.showToast(`Wallpaper diterapkan (sesi aktif).`, 'info');
      }
    };

    imgInput?.addEventListener('change', (e) => {
      handleFileUpload(e.target.files?.[0], 'image');
      imgInput.value = '';
    });
    vidInput?.addEventListener('change', (e) => {
      handleFileUpload(e.target.files?.[0], 'video');
      vidInput.value = '';
    });

    document.getElementById('btn-cw-apply-url')?.addEventListener('click', async () => {
      const url = document.getElementById('input-cw-url')?.value.trim();
      if (!url) {
        this.showToast('Masukkan URL gambar atau video terlebih dahulu.');
        return;
      }
      const isVid = /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
      const wpType = isVid ? 'video-url' : 'image-url';
      await window.library.clearCustomWallpaperBlob();
      window.library.updateCustomThemeSettings({ wallpaperType: wpType, wallpaperUrl: url, wallpaperName: url });
      this.applyCustomWallpaperMedia(wpType, url);
      this.applyTheme('custom', true);
      this.syncCustomThemeStudioUI();
      this.showToast('Wallpaper URL berhasil dipasang!', 'success');
    });

    document.getElementById('btn-cw-clear-wp')?.addEventListener('click', async () => {
      await window.library.clearCustomWallpaperBlob();
      window.library.updateCustomThemeSettings({ wallpaperType: 'none', wallpaperUrl: '', wallpaperName: '' });
      this.applyCustomWallpaperMedia('none', '');
      this.syncCustomThemeStudioUI();
      this.showToast('Wallpaper dihapus.');
    });

    document.getElementById('btn-cw-reset')?.addEventListener('click', async () => {
      await window.library.clearCustomWallpaperBlob();
      const defaults = {
        blur: 18,
        opacity: 45,
        brightness: 85,
        saturate: 115,
        radius: 18,
        accent: '#38bdf8',
        syncWallpaper: true,
        syncAlbum: false,
        wallpaperType: 'none',
        wallpaperUrl: '',
        wallpaperName: ''
      };
      window.library.updateCustomThemeSettings(defaults);
      this.applyCustomThemeVars(defaults);
      this.applyCustomWallpaperMedia('none', '');
      this.syncCustomThemeStudioUI();
      this.showToast('Pengaturan tema custom direset.');
    });
  }
}

window.ui = new UIManager();
