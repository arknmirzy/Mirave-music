/**
 * AURA - Library & LocalStorage Management
 * Handles Liked Songs, Custom Playlists, History, and Backup/Restore
 */

class MusicLibrary {
  constructor() {
    this.STORAGE_KEYS = {
      LIKED: 'aura_liked_songs',
      PLAYLISTS: 'aura_custom_playlists',
      HISTORY: 'aura_play_history',
      SETTINGS: 'aura_user_settings',
      TASTE: 'mirave_taste_profile',
      PLAY_COUNTS: 'mirave_play_counts',
      RECENT_SEARCHES: 'mirave_recent_searches',
      OFFLINE_META: 'mirave_offline_meta'
    };

    // Migrate old keys if available
    this.migrateOldKeys();

    this.likedSongs = this.load(this.STORAGE_KEYS.LIKED, []);
    this.playlists = this.load(this.STORAGE_KEYS.PLAYLISTS, []);
    this.history = this.load(this.STORAGE_KEYS.HISTORY, []);
    this.tasteProfile = this.load(this.STORAGE_KEYS.TASTE, { artists: {}, genres: {} });
    this.playCounts = this.load(this.STORAGE_KEYS.PLAY_COUNTS, {});
    this.recentSearches = this.load(this.STORAGE_KEYS.RECENT_SEARCHES, []);
    this.offlineMeta = this.load(this.STORAGE_KEYS.OFFLINE_META, {});
    this.settings = this.load(this.STORAGE_KEYS.SETTINGS, {
      engine: 'ytmusic',
      volume: 0.8,
      repeat: 'off',
      shuffle: false,
      crossfade: 0,
      eqPreset: 'flat',
      speed: 1.0,
      pitch: 0,
      linkSpeedPitch: false,
      reverb: 0,
      reverbDecay: 2.2,
      bassBoost: 0,
      trebleBoost: 0,
      lowpass: 20000,
      spatial8d: false,
      fxPreset: 'normal',
      ambientBg: true,
      theme: 'default'
    });

    // Migrate deprecated themes cleanly to default
    const allowedThemes = ['default', 'oled-black', 'liquid-glass', 'material', 'comic', 'custom'];
    if (!allowedThemes.includes(this.settings.theme)) {
      this.settings.theme = 'default';
      this.save(this.STORAGE_KEYS.SETTINGS, this.settings);
    }

    if (!this.settings.customTheme) {
      this.settings.customTheme = {
        blur: 18,
        opacity: 45,
        brightness: 85,
        saturate: 115,
        radius: 18,
        accent: '#38bdf8',
        syncWallpaper: true,
        syncAlbum: false,
        wallpaperType: 'none', // 'none', 'image-url', 'video-url', 'image-blob', 'video-blob'
        wallpaperUrl: '',
        wallpaperName: ''
      };
    }
  }

  migrateOldKeys() {
    try {
      const oldKeys = [
        ['spotifree_liked_songs', this.STORAGE_KEYS.LIKED],
        ['spotifree_custom_playlists', this.STORAGE_KEYS.PLAYLISTS],
        ['spotifree_play_history', this.STORAGE_KEYS.HISTORY],
        ['spotifree_user_settings', this.STORAGE_KEYS.SETTINGS],
        ['sonora_liked_songs', this.STORAGE_KEYS.LIKED],
        ['sonora_custom_playlists', this.STORAGE_KEYS.PLAYLISTS],
        ['sonora_play_history', this.STORAGE_KEYS.HISTORY],
        ['sonora_user_settings', this.STORAGE_KEYS.SETTINGS]
      ];
      for (const [oldKey, newKey] of oldKeys) {
        const val = localStorage.getItem(oldKey);
        if (val && !localStorage.getItem(newKey)) {
          localStorage.setItem(newKey, val);
        }
      }
    } catch (e) {
      // Ignore migration errors
    }
  }

  load(key, fallback) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.warn('LocalStorage load error:', e);
      return fallback;
    }
  }

  save(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }

  // --- Liked Songs ---
  isLiked(songId) {
    return this.likedSongs.some(s => s.id === songId);
  }

  toggleLike(song) {
    if (!song || !song.id) return false;
    const index = this.likedSongs.findIndex(s => s.id === song.id);
    let liked = false;
    if (index >= 0) {
      this.likedSongs.splice(index, 1);
      liked = false;
    } else {
      this.likedSongs.unshift({
        id: song.id,
        title: song.title,
        artist: song.artist,
        duration: song.duration,
        durationSec: song.durationSec || 0,
        thumbnail: song.thumbnail,
        engine: song.engine || 'ytmusic',
        likedAt: Date.now()
      });
      liked = true;
      this.recordTasteSignal(song, 3);
    }
    this.save(this.STORAGE_KEYS.LIKED, this.likedSongs);
    return liked;
  }

  getLikedSongs() {
    return this.likedSongs;
  }

  // --- Playlists ---
  getPlaylists() {
    return this.playlists;
  }

  getPlaylist(id) {
    return this.playlists.find(p => p.id === id);
  }

  createPlaylist(name) {
    const trimmed = (name || '').trim();
    if (!trimmed) return null;
    const newPlaylist = {
      id: 'pl_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      name: trimmed,
      createdAt: Date.now(),
      songs: []
    };
    this.playlists.push(newPlaylist);
    this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
    return newPlaylist;
  }

  deletePlaylist(id) {
    this.playlists = this.playlists.filter(p => p.id !== id);
    this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
  }

  renamePlaylist(id, newName) {
    const trimmed = (newName || '').trim();
    if (!trimmed) return false;
    const pl = this.getPlaylist(id);
    if (!pl) return false;
    pl.name = trimmed.slice(0, 50);
    this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
    return true;
  }

  updatePlaylistCover(playlistId, coverDataUrl) {
    const pl = this.getPlaylist(playlistId);
    if (!pl) return false;
    if (coverDataUrl) {
      pl.cover = coverDataUrl;
    } else {
      delete pl.cover;
    }
    this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
    return true;
  }

  addSongToPlaylist(playlistId, song) {
    const pl = this.getPlaylist(playlistId);
    if (!pl) return false;
    if (pl.songs.some(s => s.id === song.id)) {
      return false; // already in playlist
    }
    pl.songs.push({
      id: song.id,
      title: song.title,
      artist: song.artist,
      duration: song.duration,
      durationSec: song.durationSec || 0,
      thumbnail: song.thumbnail,
      engine: song.engine || 'ytmusic'
    });
    this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
    return true;
  }

  removeSongFromPlaylist(playlistId, songId) {
    const pl = this.getPlaylist(playlistId);
    if (!pl) return;
    pl.songs = pl.songs.filter(s => s.id !== songId);
    this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
  }

  // --- History ---
  addToHistory(song) {
    if (!song || !song.id) return;
    this.history = this.history.filter(s => s.id !== song.id);
    this.history.unshift({
      id: song.id,
      title: song.title,
      artist: song.artist,
      duration: song.duration,
      durationSec: song.durationSec || 0,
      thumbnail: song.thumbnail,
      engine: song.engine || 'ytmusic',
      playedAt: Date.now()
    });
    if (this.history.length > 50) this.history.pop();
    this.save(this.STORAGE_KEYS.HISTORY, this.history);

    // Track play counts for Mini Stats
    const prev = this.playCounts[song.id];
    this.playCounts[song.id] = {
      song: {
        id: song.id,
        title: song.title,
        artist: song.artist,
        duration: song.duration,
        durationSec: song.durationSec || 0,
        thumbnail: song.thumbnail,
        engine: song.engine || 'ytmusic'
      },
      count: (prev?.count || 0) + 1,
      lastPlayed: Date.now()
    };
    this.save(this.STORAGE_KEYS.PLAY_COUNTS, this.playCounts);

    this.recordTasteSignal(song, 1);
  }

  getHistory() {
    return this.history;
  }

  clearHistory() {
    this.history = [];
    this.save(this.STORAGE_KEYS.HISTORY, this.history);
  }

  // --- Recent Searches ---
  getRecentSearches() {
    return Array.isArray(this.recentSearches) ? this.recentSearches : [];
  }

  addRecentSearch(query) {
    const q = (query || '').trim();
    if (!q || q.length < 2) return;
    this.recentSearches = this.getRecentSearches().filter(item => item.toLowerCase() !== q.toLowerCase());
    this.recentSearches.unshift(q);
    if (this.recentSearches.length > 8) this.recentSearches = this.recentSearches.slice(0, 8);
    this.save(this.STORAGE_KEYS.RECENT_SEARCHES, this.recentSearches);
  }

  removeRecentSearch(query) {
    const q = (query || '').trim().toLowerCase();
    this.recentSearches = this.getRecentSearches().filter(item => item.toLowerCase() !== q);
    this.save(this.STORAGE_KEYS.RECENT_SEARCHES, this.recentSearches);
  }

  clearRecentSearches() {
    this.recentSearches = [];
    this.save(this.STORAGE_KEYS.RECENT_SEARCHES, this.recentSearches);
  }

  getTopPlayedSongs(limit = 10) {
    return Object.values(this.playCounts || {})
      .filter(entry => entry && entry.song && entry.song.id)
      .sort((a, b) => (b.count - a.count) || (b.lastPlayed - a.lastPlayed))
      .slice(0, limit);
  }

  getListeningStats() {
    const entries = Object.values(this.playCounts || {});
    const totalPlays = entries.reduce((sum, e) => sum + (e.count || 0), 0);
    return {
      totalPlays,
      uniqueTracks: entries.length,
      likedCount: this.likedSongs.length,
      playlistCount: this.playlists.length
    };
  }

  // --- Taste Profile & Recommendation Signals ---
  inferGenresFromSong(song) {
    const text = `${song?.title || ''} ${song?.artist || ''}`.toLowerCase();
    const genreMap = [
      { key: 'Lofi & Chill', re: /\b(lofi|lo-fi|chill|beats|study|sleep|ambient)\b/ },
      { key: 'Indie', re: /\b(indie|folk|hindia|feast|tulus|nadin|pamungkas|fiersa|reality club|mac demarco|clairo|boy pablo|rex orange)\b/ },
      { key: 'K-Pop', re: /\b(kpop|k-pop|bts|blackpink|newjeans|aespa|ive|stray kids|twice|seventeen|jungkook|iu)\b/ },
      { key: 'J-Pop', re: /\b(jpop|j-pop|yoasobi|ado|kenshi|fujii kaze|vaundy|anime|radwimps|eve)\b/ },
      { key: 'R&B / Soul', re: /\b(r&b|rnb|soul|sza|frank ocean|daniel caesar|niki|keshi|the weeknd|brent faiyaz|joji)\b/ },
      { key: 'Hip-Hop / Rap', re: /\b(hip hop|hip-hop|rap|trap|kendrick|drake|travis scott|kanye|tyler|rich brian)\b/ },
      { key: 'Rock / Alt', re: /\b(rock|metal|punk|grunge|alternative|arctic monkeys|radiohead|nirvana|linkin park|oasis|coldplay)\b/ },
      { key: 'Electronic / EDM', re: /\b(edm|electronic|house|techno|synthwave|phonk|remix|dj|fred again|calvin harris|alan walker)\b/ },
      { key: 'Acoustic', re: /\b(acoustic|akustik|unplugged|piano|guitar)\b/ },
      { key: 'Pop', re: /\b(pop|billie eilish|taylor swift|ariana|dua lipa|bruno mars|sabrina|olivia rodrigo|mahalini|tiara|lyodra)\b/ }
    ];
    const matched = [];
    for (const g of genreMap) {
      if (g.re.test(text)) matched.push(g.key);
    }
    return matched;
  }

  isValidTasteArtist(name = '') {
    const clean = name.trim();
    if (!clean || clean.length < 2) return false;
    if (/^(various artists|unknown|unknown artist|youtube|official|topic|lyrics|music|audio|vevo|record|records)$/i.test(clean)) return false;
    if (/\b(lyrics|lyric video|official channel|music channel|topic|karaoke|playlist)\b/i.test(clean)) return false;
    return true;
  }

  recordTasteSignal(song, weight = 1, explicitGenre = null) {
    if (!this.tasteProfile || typeof this.tasteProfile !== 'object') {
      this.tasteProfile = { artists: {}, genres: {} };
    }
    if (!this.tasteProfile.artists) this.tasteProfile.artists = {};
    if (!this.tasteProfile.genres) this.tasteProfile.genres = {};

    if (song && song.artist) {
      const cleanArtist = song.artist
        .replace(/\s*-\s*Topic$/i, '')
        .split(/[,&]|feat\.|ft\.|\bx\b/i)[0]
        .trim();
      if (this.isValidTasteArtist(cleanArtist)) {
        this.tasteProfile.artists[cleanArtist] = (this.tasteProfile.artists[cleanArtist] || 0) + weight;
      }
    }

    if (explicitGenre) {
      this.tasteProfile.genres[explicitGenre] = (this.tasteProfile.genres[explicitGenre] || 0) + weight;
    } else if (song) {
      const inferred = this.inferGenresFromSong(song);
      inferred.forEach(g => {
        this.tasteProfile.genres[g] = (this.tasteProfile.genres[g] || 0) + weight;
      });
    }

    this.save(this.STORAGE_KEYS.TASTE, this.tasteProfile);
  }

  getTasteProfile() {
    // Backfill from existing likedSongs & history if profile is empty
    const hasArtists = Object.keys(this.tasteProfile?.artists || {}).length > 0;
    if (!hasArtists && (this.likedSongs.length > 0 || this.history.length > 0)) {
      this.likedSongs.slice(0, 30).forEach(s => this.recordTasteSignal(s, 3));
      this.history.slice(0, 30).forEach(s => this.recordTasteSignal(s, 1));
    }

    const topArtists = Object.entries(this.tasteProfile?.artists || {})
      .filter(([name]) => this.isValidTasteArtist(name))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name);

    const topGenres = Object.entries(this.tasteProfile?.genres || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    const seedTracks = [...this.likedSongs.slice(0, 3), ...this.history.slice(0, 3)]
      .filter(s => s && s.id && s.title && this.isValidTasteArtist(s.artist || ''))
      .slice(0, 5)
      .map(s => ({ id: s.id, title: s.title, artist: s.artist }));

    const excludeIds = [
      ...this.history.slice(0, 12).map(s => s.id),
      ...this.likedSongs.slice(0, 8).map(s => s.id)
    ].filter(Boolean);

    return {
      artists: topArtists,
      genres: topGenres,
      seedTracks,
      excludeIds: [...new Set(excludeIds)]
    };
  }

  // --- Settings ---
  getSettings() {
    return this.settings;
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    this.save(this.STORAGE_KEYS.SETTINGS, this.settings);
  }

  getCustomThemeSettings() {
    return this.settings.customTheme || {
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
  }

  updateCustomThemeSettings(partial) {
    const next = { ...this.getCustomThemeSettings(), ...partial };
    this.updateSettings({ customTheme: next });
    return next;
  }

  _openWallpaperDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB not supported'));
      const req = indexedDB.open('mirave_custom_wallpapers', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('wallpapers')) {
          db.createObjectStore('wallpapers');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async saveCustomWallpaperBlob(blob) {
    const db = await this._openWallpaperDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('wallpapers', 'readwrite');
      tx.objectStore('wallpapers').put(blob, 'active_wallpaper');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async loadCustomWallpaperBlob() {
    const db = await this._openWallpaperDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('wallpapers', 'readonly');
      const req = tx.objectStore('wallpapers').get('active_wallpaper');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async clearCustomWallpaperBlob() {
    try {
      const db = await this._openWallpaperDB();
      return await new Promise((resolve) => {
        const tx = db.transaction('wallpapers', 'readwrite');
        tx.objectStore('wallpapers').delete('active_wallpaper');
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  // --- Import / Export Backup ---
  exportLibrary() {
    const data = {
      version: 2,
      app: 'Mirave Music',
      exportedAt: new Date().toISOString(),
      likedSongs: this.likedSongs,
      playlists: this.playlists,
      history: this.history,
      playCounts: this.playCounts,
      tasteProfile: this.tasteProfile
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().slice(0, 10);
    a.download = `mirave-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importLibrary(jsonData) {
    try {
      const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      if (!data || typeof data !== 'object') return null;

      let likedAdded = 0;
      let playlistsAdded = 0;
      let songsAdded = 0;

      if (Array.isArray(data.likedSongs)) {
        const existingIds = new Set(this.likedSongs.map(s => s.id));
        for (const s of data.likedSongs) {
          if (s && s.id && !existingIds.has(s.id)) {
            this.likedSongs.push(s);
            existingIds.add(s.id);
            likedAdded++;
          }
        }
        this.save(this.STORAGE_KEYS.LIKED, this.likedSongs);
      }

      if (Array.isArray(data.playlists)) {
        for (const imp of data.playlists) {
          if (!imp || !imp.name) continue;
          const existing = this.playlists.find(p => p.name.toLowerCase() === imp.name.trim().toLowerCase());
          if (existing) {
            const existingSongs = new Set(existing.songs.map(s => s.id));
            for (const s of (imp.songs || [])) {
              if (s && s.id && !existingSongs.has(s.id)) {
                existing.songs.push(s);
                existingSongs.add(s.id);
                songsAdded++;
              }
            }
          } else {
            const newPl = {
              id: imp.id || ('pl_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7)),
              name: imp.name.trim(),
              createdAt: imp.createdAt || Date.now(),
              songs: Array.isArray(imp.songs) ? imp.songs.filter(s => s && s.id) : []
            };
            if (imp.cover) newPl.cover = imp.cover;
            this.playlists.push(newPl);
            playlistsAdded++;
            songsAdded += newPl.songs.length;
          }
        }
        this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
      }

      if (Array.isArray(data.history)) {
        const histIds = new Set(this.history.map(s => s.id));
        for (const h of data.history) {
          if (h && h.id && !histIds.has(h.id)) {
            this.history.push(h);
            histIds.add(h.id);
          }
        }
        this.history = this.history.slice(0, 50);
        this.save(this.STORAGE_KEYS.HISTORY, this.history);
      }

      if (data.playCounts && typeof data.playCounts === 'object') {
        for (const [id, entry] of Object.entries(data.playCounts)) {
          if (!entry || !entry.song) continue;
          if (!this.playCounts[id]) {
            this.playCounts[id] = entry;
          } else {
            this.playCounts[id].count = Math.max(this.playCounts[id].count || 0, entry.count || 0);
          }
        }
        this.save(this.STORAGE_KEYS.PLAY_COUNTS, this.playCounts);
      }

      return { likedAdded, playlistsAdded, songsAdded };
    } catch (e) {
      console.error('Import library failed:', e);
      return null;
    }
  }

  // --- Offline Audio Storage & Local Lossless (IndexedDB) ---
  _openOfflineAudioDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB tidak didukung'));
      const req = indexedDB.open('mirave_offline_audio', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('tracks')) {
          db.createObjectStore('tracks', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  isOfflineSaved(songId) {
    return Boolean(songId && this.offlineMeta && this.offlineMeta[songId]);
  }

  getOfflineTrackMeta(songId) {
    return (songId && this.offlineMeta?.[songId]) || null;
  }

  getOfflineTracks() {
    return Object.values(this.offlineMeta || {}).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  }

  getOfflineTotalBytes() {
    return Object.values(this.offlineMeta || {}).reduce((acc, item) => acc + (item.size || 0), 0);
  }

  async saveOfflineTrack(song, blob, extra = {}) {
    if (!song || !song.id || !blob) return false;
    const db = await this._openOfflineAudioDB();
    const meta = {
      id: song.id,
      title: song.title || 'Tanpa Judul',
      artist: song.artist || 'Artis Tidak Diketahui',
      duration: song.duration || '',
      thumbnail: song.thumbnail || '',
      engine: song.engine || (extra.isLocal ? 'local' : 'ytmusic'),
      mimeType: blob.type || extra.mimeType || 'audio/mp4',
      size: blob.size || 0,
      lossless: Boolean(extra.lossless || song.lossless),
      isLocal: Boolean(extra.isLocal || song.isLocal),
      savedAt: Date.now()
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').put({ id: song.id, blob, ...meta });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });

    this.offlineMeta[song.id] = meta;
    this.save(this.STORAGE_KEYS.OFFLINE_META, this.offlineMeta);
    return meta;
  }

  async getOfflineTrackBlob(songId) {
    if (!songId || !this.isOfflineSaved(songId)) return null;
    try {
      const db = await this._openOfflineAudioDB();
      return await new Promise((resolve) => {
        const tx = db.transaction('tracks', 'readonly');
        const req = tx.objectStore('tracks').get(songId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async removeOfflineTrack(songId) {
    if (!songId) return false;
    try {
      const db = await this._openOfflineAudioDB();
      await new Promise((resolve) => {
        const tx = db.transaction('tracks', 'readwrite');
        tx.objectStore('tracks').delete(songId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {}
    delete this.offlineMeta[songId];
    this.save(this.STORAGE_KEYS.OFFLINE_META, this.offlineMeta);
    return true;
  }

  async downloadTrackOffline(song, quality = 'standard') {
    if (!song || !song.id) throw new Error('Lagu tidak valid');
    if (this.isOfflineSaved(song.id)) return this.offlineMeta[song.id];
    const url = `${window.API_BASE || ''}/api/download?id=${encodeURIComponent(song.id)}&title=${encodeURIComponent(song.title || '')}&artist=${encodeURIComponent(song.artist || '')}&quality=${encodeURIComponent(quality)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Gagal mengunduh audio dari server');
    const blob = await res.blob();
    const isLossless = quality === 'lossless' || /flac|wav|alac|aiff/i.test(blob.type || '');
    return this.saveOfflineTrack(song, blob, { lossless: isLossless });
  }

  async importLocalAudioFiles(fileList, targetPlaylistId = null) {
    const files = Array.from(fileList || []);
    const imported = [];
    for (const file of files) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      const isLossless = ['flac', 'wav', 'alac', 'aiff', 'aif'].includes(ext);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      let artist = 'File Lokal';
      let title = baseName;
      if (baseName.includes(' - ')) {
        const parts = baseName.split(' - ');
        artist = parts[0].trim() || 'File Lokal';
        title = parts.slice(1).join(' - ').trim() || baseName;
      }
      const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const song = {
        id,
        title,
        artist,
        duration: '',
        thumbnail: '',
        engine: 'local',
        lossless: isLossless,
        isLocal: true
      };
      await this.saveOfflineTrack(song, file, { lossless: isLossless, isLocal: true, mimeType: file.type });
      if (targetPlaylistId) {
        this.addSongToPlaylist(targetPlaylistId, song);
      }
      imported.push(song);
    }
    return imported;
  }

  async cachePlaylistOffline(playlistId, quality = 'standard', onProgress = null) {
    const pl = this.getPlaylistById(playlistId);
    if (!pl || !Array.isArray(pl.songs)) return { cached: 0, failed: 0 };
    let cached = 0;
    let failed = 0;
    const total = pl.songs.length;
    for (let i = 0; i < total; i++) {
      const song = pl.songs[i];
      try {
        if (!this.isOfflineSaved(song.id)) {
          await this.downloadTrackOffline(song, quality);
        }
        cached++;
      } catch {
        failed++;
      }
      if (typeof onProgress === 'function') {
        onProgress(i + 1, total, song);
      }
    }
    return { cached, failed };
  }
}

window.library = new MusicLibrary();
