/**
 * SPOTIFREE - Search Controller (YouTube Music & YouTube Standard)
 * Fast debounced queries, dual engine switching, and result rendering
 */

class SearchManager {
  constructor() {
    this.searchInput = document.getElementById('global-search-input');
    this.clearBtn = document.getElementById('search-clear-btn');
    this.resultsList = document.getElementById('search-results-list');
    this.initialState = document.getElementById('search-initial-state');
    this.loadingEl = document.getElementById('search-loading');

    this.activeEngine = 'ytmusic'; // 'ytmusic' or 'youtube'
    this.debounceTimer = null;
    this.lastQuery = '';
    this.currentResults = [];

    this.init();
  }

  init() {
    if (!this.searchInput) return;

    // Restore saved engine silently (no startup toast)
    if (window.library) {
      const s = window.library.getSettings();
      if (s.engine) {
        this.setEngine(s.engine, true);
      }
    }

    this.renderRecentSearches();

    // Input debounce listener (also handle Android IME compositionend)
    const onType = (e) => {
      const q = (e.target.value || '').trim();
      if (this.clearBtn) {
        this.clearBtn.style.display = q ? 'flex' : 'none';
      }

      // Always switch to search view when typing
      if (window.ui && window.ui.currentView !== 'search') {
        window.ui.switchView('search');
      }

      clearTimeout(this.debounceTimer);
      if (!q) {
        this.clearResults();
        return;
      }

      this.debounceTimer = setTimeout(() => {
        this.executeSearch(q);
      }, 350);
    };
    this.searchInput.addEventListener('input', onType);
    this.searchInput.addEventListener('compositionend', onType);

    // Instant search on Enter key
    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(this.debounceTimer);
        const q = this.searchInput.value.trim();
        if (q) {
          if (window.ui && window.ui.currentView !== 'search') {
            window.ui.switchView('search');
          }
          this.executeSearch(q, true);
        }
      }
    });

    this.searchInput.addEventListener('focus', () => {
      if (window.ui && window.ui.currentView !== 'search') {
        window.ui.switchView('search');
      }
    });

    if (this.clearBtn) {
      this.clearBtn.addEventListener('click', () => {
        this.searchInput.value = '';
        this.clearBtn.style.display = 'none';
        this.clearResults();
        this.searchInput.focus();
      });
    }

    // Engine toggle buttons (Sidebar and Search View)
    document.querySelectorAll('[data-engine]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const engine = e.currentTarget.dataset.engine;
        this.setEngine(engine);
        if (this.searchInput.value.trim()) {
          this.executeSearch(this.searchInput.value.trim(), true);
        }
      });
    });

    // Topbar engine badge click to cycle between YT Music -> YouTube -> SoundCloud
    const badge = document.getElementById('active-engine-badge');
    if (badge) {
      badge.addEventListener('click', () => {
        const order = ['ytmusic', 'youtube', 'soundcloud'];
        const next = order[(order.indexOf(this.activeEngine) + 1) % order.length];
        this.setEngine(next);
        if (this.searchInput.value.trim()) {
          this.executeSearch(this.searchInput.value.trim(), true);
        }
      });
    }

    // Quick Genre / Filter Chips
    document.querySelectorAll('.chip[data-query]').forEach(chip => {
      chip.addEventListener('click', (e) => {
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const genreLabel = e.currentTarget.textContent.trim();
        if (window.library && genreLabel && genreLabel !== 'Global Viral') {
          window.library.recordTasteSignal(null, 2, genreLabel);
        }
        const q = e.currentTarget.dataset.query;
        this.searchQuery(q);
      });
    });
  }

  setEngine(engine, silent = false) {
    this.activeEngine = engine;
    if (window.library) {
      window.library.updateSettings({ engine });
    }

    // Update buttons UI
    document.querySelectorAll('[data-engine]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.engine === engine);
    });

    // Update topbar badge
    const badgeText = document.querySelector('#active-engine-badge .badge-text');
    if (badgeText) {
      badgeText.textContent = engine === 'soundcloud' ? 'SoundCloud' : (engine === 'ytmusic' ? 'YT Music' : 'YouTube');
    }

    if (!silent && window.ui) {
      const names = {
        ytmusic: 'YouTube Music (Lagu & Album)',
        youtube: 'YouTube Standard (Video & Cover)',
        soundcloud: 'SoundCloud (Indie, DJ & Remix)'
      };
      window.ui.showToast(`Engine diubah ke: ${names[engine] || engine}`);
    }
  }

  searchQuery(q) {
    if (!q) return;
    if (this.searchInput) {
      this.searchInput.value = q;
      if (this.clearBtn) this.clearBtn.style.display = 'flex';
    }
    if (window.ui) {
      window.ui.switchView('search');
    }
    this.executeSearch(q);
  }

  async executeSearch(query, force = false) {
    if (!query || (!force && query === this.lastQuery)) return;
    this.lastQuery = query;

    if (this.initialState) this.initialState.style.display = 'none';
    if (this.loadingEl) this.loadingEl.style.display = 'block';
    if (this.resultsList) this.resultsList.style.display = 'none';

    const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
    const url = `${apiBase}/api/search?q=${encodeURIComponent(query)}&engine=${this.activeEngine}`;

    try {
      let data = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          data = await res.json();
          break;
        } catch (err) {
          if (attempt === 0) {
            await new Promise(r => setTimeout(r, 700));
            continue;
          }
          throw err;
        }
      }

      this.currentResults = data?.songs || [];

      if (window.library && query.trim().length >= 2) {
        window.library.addRecentSearch(query.trim());
        this.renderRecentSearches();
      }

      if (this.loadingEl) this.loadingEl.style.display = 'none';

      if (this.currentResults.length === 0) {
        if (this.resultsList) {
          const safeQ = window.ui ? window.ui.escapeHtml(query) : query;
          this.resultsList.innerHTML = `<div class="empty-text">Tidak ada hasil ditemukan untuk "${safeQ}". Coba kata kunci lain atau ganti search engine.</div>`;
          this.resultsList.style.display = 'flex';
        }
        return;
      }

      this.renderResults(this.currentResults);
    } catch (err) {
      console.error('Search request failed:', err);
      this.lastQuery = '';
      if (this.loadingEl) this.loadingEl.style.display = 'none';
      if (this.resultsList) {
        this.resultsList.innerHTML = `
          <div class="empty-text" style="display:flex;flex-direction:column;align-items:center;gap:10px;">
            <span>Terjadi kesalahan saat mencari lagu. Periksa koneksi internet Anda.</span>
            <button type="button" id="btn-retry-search" class="chip active" style="cursor:pointer;">Coba Lagi</button>
          </div>
        `;
        this.resultsList.style.display = 'flex';
        document.getElementById('btn-retry-search')?.addEventListener('click', () => this.executeSearch(query, true));
      }
    }
  }

  renderResults(songs) {
    if (!this.resultsList) return;
    this.resultsList.innerHTML = '';
    this.resultsList.style.display = 'flex';

    if (window.ui) {
      // Pass 'radio' as queueContext so playing from Search triggers algorithmic radio queue
      // instead of filling the queue with duplicate search results
      window.ui.renderTrackRows(this.resultsList, songs, 'radio');
    }
  }

  clearResults() {
    this.lastQuery = '';
    this.currentResults = [];
    if (this.resultsList) {
      this.resultsList.innerHTML = '';
      this.resultsList.style.display = 'none';
    }
    if (this.initialState) this.initialState.style.display = 'flex';
    if (this.loadingEl) this.loadingEl.style.display = 'none';
    this.renderRecentSearches();
  }

  renderRecentSearches() {
    const container = document.getElementById('search-recent-container');
    if (!container || !window.library) return;
    const recents = window.library.getRecentSearches();
    if (!recents || recents.length === 0) {
      container.style.display = 'none';
      container.innerHTML = '';
      return;
    }

    container.style.display = 'flex';
    container.innerHTML = `
      <div class="search-recent-header">
        <span>Pencarian Terakhir</span>
        <button type="button" class="search-recent-clear" id="btn-clear-recent-searches">Hapus</button>
      </div>
      <div class="search-recent-chips"></div>
    `;

    const chipsWrap = container.querySelector('.search-recent-chips');
    recents.forEach(term => {
      const chip = document.createElement('div');
      chip.className = 'recent-search-chip';

      const textBtn = document.createElement('button');
      textBtn.type = 'button';
      textBtn.className = 'recent-chip-text';
      textBtn.textContent = term;
      textBtn.addEventListener('click', () => this.searchQuery(term));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'recent-chip-del';
      delBtn.title = 'Hapus dari riwayat';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.library.removeRecentSearch(term);
        this.renderRecentSearches();
      });

      chip.appendChild(textBtn);
      chip.appendChild(delBtn);
      chipsWrap.appendChild(chip);
    });

    container.querySelector('#btn-clear-recent-searches')?.addEventListener('click', () => {
      window.library.clearRecentSearches();
      this.renderRecentSearches();
    });
  }
}

window.searchManager = new SearchManager();
