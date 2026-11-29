/**
 * SPOTIFREE - UI Controller
 * Views navigation, rendering components, modals, toasts, and mobile interactions
 */

window.API_BASE = (window.location.protocol === 'file:' || (window.location.port !== '3000' && window.location.port !== ''))
  ? 'http://localhost:3000'
  : '';

class UIManager {
  constructor() {
    this.currentView = 'home';
    this.viewHistory = ['home'];
    this.historyPos = 0;
    this.activePlaylistId = null;

    this.initNavigation();
    this.initDrawers();
    this.initMobileModals();
    this.initModals();
    this.initTheme();
  }

  // --- Theme Management (Default / Liquid Glass) ---
  initTheme() {
    const savedTheme = window.library?.getSettings()?.theme || 'default';
    this.applyTheme(savedTheme, false);

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      this.toggleTheme();
    });
  }

  getActiveTheme() {
    const classes = ['liquid-glass', 'doff-white', 'oled-black', 'warm-vinyl', 'aurora'];
    for (const c of classes) {
      if (document.body.classList.contains(`theme-${c}`)) return c;
    }
    return 'default';
  }

  applyTheme(theme, save = true) {
    const validThemes = ['default', 'liquid-glass', 'doff-white', 'oled-black', 'warm-vinyl', 'aurora'];
    const target = validThemes.includes(theme) ? theme : 'default';

    if (save) {
      document.body.classList.add('theme-transitioning');
      clearTimeout(this._themeTransTimer);
      this._themeTransTimer = setTimeout(() => {
        document.body.classList.remove('theme-transitioning');
      }, 720);
    }

    document.body.classList.toggle('theme-liquid-glass', target === 'liquid-glass');
    document.body.classList.toggle('theme-doff-white', target === 'doff-white');
    document.body.classList.toggle('theme-oled-black', target === 'oled-black');
    document.body.classList.toggle('theme-warm-vinyl', target === 'warm-vinyl');
    document.body.classList.toggle('theme-aurora', target === 'aurora');

    const shortLabels = {
      default: 'Default',
      'liquid-glass': 'Glass',
      'doff-white': 'Doff',
      'oled-black': 'OLED',
      'warm-vinyl': 'Vinyl',
      aurora: 'Aurora'
    };

    const btn = document.getElementById('btn-theme-toggle');
    const label = document.getElementById('theme-toggle-label');
    if (btn) btn.classList.toggle('active', target !== 'default');
    if (label) {
      label.textContent = shortLabels[target] || 'Default';
    }

    document.querySelectorAll('.fx-theme-opt').forEach(opt => {
      opt.classList.toggle('active', opt.dataset.themeOpt === target);
    });

    if (save && window.library) {
      window.library.updateSettings({ theme: target });
    }
  }

  toggleTheme() {
    const cur = this.getActiveTheme();
    const order = ['default', 'liquid-glass', 'doff-white', 'oled-black', 'warm-vinyl', 'aurora'];
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.applyTheme(next, true);
    const names = {
      default: 'Tema Default aktif.',
      'liquid-glass': 'Tema Liquid Glass aktif!',
      'doff-white': 'Tema Doff Putih aktif!',
      'oled-black': 'Tema True OLED aktif!',
      'warm-vinyl': 'Tema Warm Vinyl aktif!',
      aurora: 'Tema Aurora Borealis aktif!'
    };
    this.showToast(names[next]);
  }

  // --- Views Navigation ---
  initNavigation() {
    // Desktop sidebar nav items
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const view = e.currentTarget.dataset.view;
        this.navigateTo(view);
      });
    });

    // Mobile bottom nav items
    document.querySelectorAll('.mobile-bottom-nav .mobile-nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const view = e.currentTarget.dataset.view;
        this.navigateTo(view);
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

    // Genre Cards on Explore view
    document.querySelectorAll('.genre-card[data-query]').forEach(card => {
      card.addEventListener('click', (e) => {
        const q = e.currentTarget.dataset.query;
        if (window.searchManager) {
          window.searchManager.searchQuery(q);
        }
      });
    });

    // Hero Play Popular button
    const heroPlay = document.getElementById('btn-hero-play-popular');
    if (heroPlay) {
      heroPlay.addEventListener('click', () => {
        const firstShelfCard = document.querySelector('#home-shelves-container .music-card');
        if (firstShelfCard && firstShelfCard.dataset.song) {
          const song = JSON.parse(firstShelfCard.dataset.song);
          if (window.player) window.player.playSong(song);
        } else if (window.searchManager) {
          window.searchManager.searchQuery('top hits indonesia 2024');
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
        if (window.player) {
          window.player.toggleShuffle();
          const detailPlay = document.getElementById('btn-detail-play-all');
          if (detailPlay) detailPlay.click();
        }
      });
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
    if (pushHistory) {
      this.viewHistory = this.viewHistory.slice(0, this.historyPos + 1);
      this.viewHistory.push(viewId);
      this.historyPos = this.viewHistory.length - 1;
    }

    this.currentView = viewId;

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

    // Scroll main container to top
    const mainContainer = document.getElementById('main-container');
    if (mainContainer) mainContainer.scrollTop = 0;

    // View specific updates
    if (viewId === 'home') {
      if (window.refreshHomeIfStale) window.refreshHomeIfStale();
    } else if (viewId === 'library') {
      this.updateLibraryView();
    }
  }

  openLikedView() {
    this.activePlaylistId = 'liked';
    this.switchView('playlist-detail');

    const cover = document.getElementById('detail-cover');
    const title = document.getElementById('detail-title');
    const desc = document.getElementById('detail-desc');
    const count = document.getElementById('detail-track-count');
    const delBtn = document.getElementById('btn-detail-delete-playlist');
    const changeCoverBtn = document.getElementById('btn-detail-change-cover');
    const resetCoverBtn = document.getElementById('btn-detail-reset-cover');
    const tracklist = document.getElementById('detail-tracklist');

    if (cover) {
      cover.classList.remove('editable-cover');
      cover.onclick = null;
      cover.innerHTML = `<svg viewBox="0 0 24 24" style="fill:#ffffff;"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    }
    if (title) title.textContent = 'Lagu yang Disukai';
    if (desc) desc.textContent = 'Koleksi seluruh lagu favorit Anda yang tersimpan di perangkat ini.';
    if (delBtn) delBtn.style.display = 'none';
    if (changeCoverBtn) changeCoverBtn.style.display = 'none';
    if (resetCoverBtn) resetCoverBtn.style.display = 'none';

    const songs = window.library.getLikedSongs();
    if (count) count.textContent = `${songs.length} lagu`;

    if (tracklist) {
      if (songs.length === 0) {
        tracklist.innerHTML = `<p class="empty-text">Belum ada lagu yang disukai. Klik ikon hati pada lagu untuk menambahkannya ke sini!</p>`;
      } else {
        tracklist.innerHTML = '';
        this.renderTrackRows(tracklist, songs, songs);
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
    const changeCoverBtn = document.getElementById('btn-detail-change-cover');
    const resetCoverBtn = document.getElementById('btn-detail-reset-cover');
    const coverInput = document.getElementById('playlist-cover-input');
    const tracklist = document.getElementById('detail-tracklist');

    const renderCover = (coverUrl) => {
      if (!cover) return;
      cover.classList.add('editable-cover');
      const imgOrIcon = coverUrl
        ? `<img src="${coverUrl}" alt="Playlist Cover" class="detail-cover-img">`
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

    if (delBtn) {
      delBtn.style.display = 'flex';
      delBtn.onclick = () => {
        if (confirm(`Hapus playlist "${pl.name}"?`)) {
          window.library.deletePlaylist(pl.id);
          this.updateSidebarPlaylists();
          this.switchView('library');
          this.showToast('Playlist dihapus.');
        }
      };
    }

    if (tracklist) {
      if (pl.songs.length === 0) {
        tracklist.innerHTML = `<p class="empty-text">Playlist ini masih kosong. Cari lagu dan tambahkan ke playlist ini!</p>`;
      } else {
        tracklist.innerHTML = '';
        this.renderTrackRows(tracklist, pl.songs, pl.songs, true, pl.id);
      }
    }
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
      appLayout.classList.add('drawer-open');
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
      if (tabName === 'nowplaying' && window.player) {
        window.player.updateSoundCardUI(window.player.currentSong);
      }
    };

    window.openAppDrawer = openDrawer;

    if (btnNowPlaying) {
      btnNowPlaying.addEventListener('click', () => {
        if (appLayout.classList.contains('drawer-open') && document.getElementById('drawer-nowplaying-content').classList.contains('active')) {
          appLayout.classList.remove('drawer-open');
          btnNowPlaying.classList.remove('active');
        } else {
          openDrawer('nowplaying');
        }
      });
    }

    if (btnLyrics) {
      btnLyrics.addEventListener('click', () => {
        if (appLayout.classList.contains('drawer-open') && document.getElementById('drawer-lyrics-content').classList.contains('active')) {
          appLayout.classList.remove('drawer-open');
        } else {
          openDrawer('lyrics');
        }
      });
    }

    if (btnQueue) {
      btnQueue.addEventListener('click', () => {
        if (appLayout.classList.contains('drawer-open') && document.getElementById('drawer-queue-content').classList.contains('active')) {
          appLayout.classList.remove('drawer-open');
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
      if (enable && !appLayout.classList.contains('drawer-open')) {
        openDrawer('lyrics');
      }
      rightDrawer.classList.toggle('apple-zoom', enable);
      document.body.classList.toggle('apple-zoom-open', enable);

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

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && rightDrawer?.classList.contains('apple-zoom')) {
        setAppleZoom(false);
      }
    });

    if (btnClose) {
      btnClose.addEventListener('click', () => {
        setAppleZoom(false);
        appLayout.classList.remove('drawer-open');
        if (btnNowPlaying) btnNowPlaying.classList.remove('active');
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', () => {
        setAppleZoom(false);
        appLayout.classList.remove('drawer-open');
        if (btnNowPlaying) btnNowPlaying.classList.remove('active');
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
          window.library.toggleLike(cur);
          if (window.player) {
            window.player.updateLikeButton(scLikeBtn, cur.id);
            window.player.updateLikeButton(window.player.dtLikeBtn, cur.id);
            window.player.updateLikeButton(window.player.fsLikeBtn, cur.id);
          }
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

    const clearQueueBtn = document.getElementById('btn-clear-queue');
    if (clearQueueBtn) {
      clearQueueBtn.addEventListener('click', () => {
        if (window.player) {
          window.player.queue = window.player.currentSong ? [window.player.currentSong] : [];
          window.player.queueIndex = 0;
          this.updateQueueUI();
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

    const openFs = () => {
      if (fsModal) {
        fsModal.classList.add('open');
        if (window.player) {
          window.player.updateSoundCardUI(window.player.currentSong);
        }
      }
    };

    if (miniInfo) miniInfo.addEventListener('click', openFs);
    if (miniThumb) miniThumb.addEventListener('click', openFs);

    if (fsDismiss && fsModal) {
      fsDismiss.addEventListener('click', () => {
        fsModal.classList.remove('open');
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
          fsModal.classList.remove('open');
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
          document.getElementById('app')?.classList.remove('drawer-open');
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

      const sourceLabel = song.engine === 'youtube' ? 'YouTube' : 'YT Music';
      const sourceClass = song.engine === 'youtube' ? 'badge-yt' : 'badge-ytm';

      row.innerHTML = `
        <div class="track-num">${index + 1}</div>
        <svg class="track-row-play-icon" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        <img class="track-thumb" src="${song.thumbnail || 'icons/cover-placeholder.svg?v=4.3.0'}" alt="Cover" loading="lazy" onerror="this.src='icons/cover-placeholder.svg?v=4.3.0'">
        <div class="track-info-col">
          <div class="track-title-text" title="${this.escapeHtml(song.title)}">${this.escapeHtml(song.title)}</div>
          <div class="track-artist-text artist-link" title="Lihat artis: ${this.escapeHtml(song.artist)}">${this.escapeHtml(song.artist)}</div>
        </div>
        <div class="track-source-col">
          <span class="track-source-pill ${sourceClass}">${sourceLabel}</span>
        </div>
        <div class="track-duration-col">${song.duration || ''}</div>
        <div class="track-action-col">
          <button class="btn-track-action btn-row-next" title="Putar Berikutnya">
            <svg viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>
          </button>
          <button class="btn-track-action btn-row-download" title="Unduh Audio Offline">
            <svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2zm7-18v10.17l3.59-3.58L17 10l-5 5-5-5 1.41-1.41L11 12.17V2h1z"/></svg>
          </button>
          <button class="btn-track-action btn-row-like ${isLiked ? 'liked' : ''}" title="Sukai">
            <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          </button>
          <button class="btn-track-action btn-row-more" title="Opsi">
            <svg viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-.9-2-2-2z"/></svg>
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
          likeBtn.classList.toggle('liked', liked);
          this.showToast(liked ? 'Ditambahkan ke Lagu yang Disukai' : 'Dihapus dari Lagu yang Disukai');
          if (this.currentView === 'liked') this.openLikedView();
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
    card.className = 'music-card';
    const safeTitle = this.escapeHtml(song.title || 'Tanpa Judul');
    const safeArtist = this.escapeHtml(song.artist || 'Artis Tidak Diketahui');
    const safeThumb = this.escapeHtml(this.safeImgUrl(song.thumbnail));
    const isLiked = window.library?.isLiked?.(song.id);

    card.innerHTML = `
      <div class="card-thumb-wrap">
        <img src="${safeThumb}" alt="${safeTitle}" loading="lazy" onerror="this.src='icons/cover-placeholder.svg?v=4.3.0'">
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
        likeBtn.classList.toggle('liked', liked);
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
    row.className = 'chart-row';
    const safeTitle = this.escapeHtml(song.title || 'Tanpa Judul');
    const safeArtist = this.escapeHtml(song.artist || 'Artis Tidak Diketahui');
    const safeThumb = this.escapeHtml(this.safeImgUrl(song.thumbnail));
    const safeDur = this.escapeHtml(song.duration || '');
    const isLiked = window.library?.isLiked?.(song.id);

    row.innerHTML = `
      <span class="chart-rank ${rank <= 3 ? 'top3' : ''}">${String(rank).padStart(2, '0')}</span>
      <div class="chart-thumb-wrap">
        <img src="${safeThumb}" alt="${safeTitle}" loading="lazy" onerror="this.src='icons/cover-placeholder.svg?v=4.3.0'">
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
        likeBtn.classList.toggle('liked', liked);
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
            ${covers.map(src => `<img src="${this.escapeHtml(src)}" alt="" loading="lazy" onerror="this.src='icons/cover-placeholder.svg?v=4.3.0'">`).join('')}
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
              <button type="button" class="btn-secondary" id="btn-shuffle-foryou-album">Acak</button>
              <button type="button" class="btn-secondary" id="btn-refresh-foryou-album" title="Racik ulang mix">Perbarui</button>
            </div>
          </div>
        </div>
        <div class="shelf-grid for-you-grid"></div>
      </div>
    `;

    const playBtn = container.querySelector('#btn-play-foryou-album');
    const shuffleBtn = container.querySelector('#btn-shuffle-foryou-album');
    const refreshBtn = container.querySelector('#btn-refresh-foryou-album');

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (window.player && album.items.length > 0) {
          window.player.playSong(album.items[0], album.items);
        }
      });
    }
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        if (window.player && album.items.length > 0) {
          const shuffled = [...album.items].sort(() => Math.random() - 0.5);
          window.player.playSong(shuffled[0], shuffled);
        }
      });
    }
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (window.refreshForYouAlbum) {
          refreshBtn.disabled = true;
          refreshBtn.textContent = 'Meracik...';
          window.refreshForYouAlbum().finally(() => {
            refreshBtn.disabled = false;
            refreshBtn.textContent = 'Perbarui';
          });
        }
      });
    }

    const grid = container.querySelector('.for-you-grid');
    album.items.forEach(song => {
      grid.appendChild(this.createMusicCard(song, album.items));
    });
  }

  // --- Render Home Shelves & Ranked Charts ---
  renderHomeShelves(data) {
    const container = document.getElementById('home-shelves-container');
    if (!container || !data || !Array.isArray(data.sections)) return;

    container.innerHTML = '';
    const fragment = document.createDocumentFragment();

    data.sections.forEach(section => {
      if (!Array.isArray(section.items) || section.items.length === 0) return;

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

    // Dynamic playlists grid
    const grid = document.getElementById('library-playlists-grid');
    if (grid) {
      grid.innerHTML = '';
      const playlists = window.library.getPlaylists();
      playlists.forEach(pl => {
        const card = document.createElement('div');
        card.className = 'music-card';
        const thumbMarkup = pl.cover
          ? `<img src="${pl.cover}" alt="${pl.name}" loading="lazy">`
          : `<svg viewBox="0 0 24 24" style="width:48px;height:48px;fill:#b3b3b3;"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>`;
        card.innerHTML = `
          <div class="card-thumb-wrap" style="background:#282828; display:flex; align-items:center; justify-content:center;">
            ${thumbMarkup}
            <button class="card-play-btn" title="Putar">
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </button>
          </div>
          <div class="card-title">${pl.name}</div>
          <div class="card-artist">${pl.songs.length} lagu</div>
        `;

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
          <img class="queue-thumb" src="${cur.thumbnail || 'icons/cover-placeholder.svg?v=4.3.0'}" alt="Cover" onerror="this.src='icons/cover-placeholder.svg?v=4.3.0'">
          <div class="queue-item-info">
            <div class="queue-item-title">${cur.title}</div>
            <div class="queue-item-artist">${cur.artist}</div>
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
        modeTag.innerHTML = `<span class="queue-mode-dot"></span><span>Radio Algoritma • Lagu Serupa</span>`;
        upcomingList.appendChild(modeTag);
      }

      if (upcoming.length === 0) {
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
          <img class="queue-thumb" src="${song.thumbnail || 'icons/cover-placeholder.svg?v=4.3.0'}" alt="Cover" onerror="this.src='icons/cover-placeholder.svg?v=4.3.0'">
          <div class="queue-item-info">
            <div class="queue-item-title">${this.escapeHtml(song.title)}</div>
            <div class="queue-item-artist">${this.escapeHtml(song.artist)}</div>
          </div>
          <div class="queue-item-actions">
            <button class="queue-move-btn" data-dir="up" title="Naikkan urutan" ${offsetIdx === 0 ? 'disabled' : ''}>▲</button>
            <button class="queue-move-btn" data-dir="down" title="Turunkan urutan" ${offsetIdx === upcoming.length - 1 ? 'disabled' : ''}>▼</button>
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
        item.addEventListener('click', () => {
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
            this.openPlaylistView(pl.id);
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
      const activeTheme = this.getActiveTheme();
      document.querySelectorAll('.fx-theme-opt').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.themeOpt === activeTheme);
      });

      document.querySelectorAll('.fx-preset-chip').forEach(c => {
        c.classList.toggle('active', c.dataset.fxPreset === fx.fxPreset);
      });
    };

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
    document.querySelectorAll('.fx-theme-opt').forEach(opt => {
      opt.addEventListener('click', (e) => {
        const chosen = e.currentTarget.dataset.themeOpt;
        this.applyTheme(chosen, true);
        const names = {
          default: 'Tema Default aktif.',
          'liquid-glass': 'Tema Liquid Glass aktif!',
          'doff-white': 'Tema Doff Putih aktif!',
          'oled-black': 'Tema True OLED aktif!',
          'warm-vinyl': 'Tema Warm Vinyl aktif!',
          aurora: 'Tema Aurora Borealis aktif!'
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

    // Clickable artist name on player bar & fullscreen player
    ['player-artist-name', 'fs-track-artist'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('artist-link');
        el.title = 'Lihat halaman artis';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const artist = window.player?.currentSong?.artist;
          if (artist) {
            document.getElementById('fullscreen-player-modal')?.classList.remove('open');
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
        document.querySelectorAll('.eq-preset-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const preset = e.currentTarget.dataset.preset;
        if (window.player) {
          window.player.setEqualizerPreset(preset);
          this.showToast(`Preset Equalizer: ${preset.toUpperCase()}`);
        }
      });
    });

    // Sleep Timer Modal
    const btnOpenSleep = document.getElementById('btn-sleep-timer-modal');
    const closeSleep = document.getElementById('btn-close-sleep-modal');
    if (btnOpenSleep) {
      btnOpenSleep.addEventListener('click', () => {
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
            window.player.repeatMode = 'off';
            this.showToast('Musik akan berhenti setelah lagu ini selesai.');
            const dot = document.getElementById('sleep-active-dot');
            if (dot) dot.style.display = 'block';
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

  downloadSong(song) {
    if (!song || !song.id) return;
    const params = new URLSearchParams({
      id: song.id,
      title: song.title || 'Mirave Track',
      artist: song.artist || ''
    });
    const url = `${window.API_BASE || ''}/api/download?${params.toString()}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${song.artist ? song.artist + ' - ' : ''}${song.title || song.id}.m4a`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    this.showToast(`Mengunduh: ${song.title}`, 'success');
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
    if (listEl) listEl.innerHTML = '<div class="loading-spinner"><div class="spinner-ring"></div><p>Mencari lagu artis...</p></div>';

    try {
      const res = await fetch(`${window.API_BASE || ''}/api/artist?name=${encodeURIComponent(artistName)}`);
      const data = await res.json();
      const tracks = Array.isArray(data?.tracks) ? data.tracks : [];

      if (countEl) countEl.textContent = `${tracks.length} lagu`;
      if (coverEl && data.thumbnail) {
        coverEl.innerHTML = `<img src="${data.thumbnail}" alt="${this.escapeHtml(artistName)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;">`;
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

  openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('open');
  }

  closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('open');
  }

  // --- Toast Notification ---
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
    toast.textContent = message;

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
}

window.ui = new UIManager();
