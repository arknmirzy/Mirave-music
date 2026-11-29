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
      TASTE: 'mirave_taste_profile'
    };

    // Migrate old keys if available
    this.migrateOldKeys();

    this.likedSongs = this.load(this.STORAGE_KEYS.LIKED, []);
    this.playlists = this.load(this.STORAGE_KEYS.PLAYLISTS, []);
    this.history = this.load(this.STORAGE_KEYS.HISTORY, []);
    this.tasteProfile = this.load(this.STORAGE_KEYS.TASTE, { artists: {}, genres: {} });
    this.settings = this.load(this.STORAGE_KEYS.SETTINGS, {
      engine: 'ytmusic',
      volume: 0.8,
      repeat: 'off',
      shuffle: false,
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
    this.recordTasteSignal(song, 1);
  }

  getHistory() {
    return this.history;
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

  // --- Import / Export Backup ---
  exportLibrary() {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      likedSongs: this.likedSongs,
      playlists: this.playlists
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  importLibrary(jsonData) {
    try {
      const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      if (Array.isArray(data.likedSongs)) {
        this.likedSongs = data.likedSongs;
        this.save(this.STORAGE_KEYS.LIKED, this.likedSongs);
      }
      if (Array.isArray(data.playlists)) {
        this.playlists = data.playlists;
        this.save(this.STORAGE_KEYS.PLAYLISTS, this.playlists);
      }
      return true;
    } catch (e) {
      console.error('Import library failed:', e);
      return false;
    }
  }
}

window.library = new MusicLibrary();
