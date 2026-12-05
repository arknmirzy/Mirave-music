/**
 * Mirave i18n - Full Indonesian (id) & English (en) Language Switcher
 */
(function () {
  const DICT = {
    id: {
      nav_home: 'Beranda',
      nav_search: 'Cari',
      nav_trending: 'Trending',
      nav_library: 'Koleksi Lagu',
      nav_liked: 'Lagu Disukai',
      mobile_nav_home: 'Home',
      mobile_nav_search: 'Cari',
      mobile_nav_trending: 'Trending',
      mobile_nav_library: 'Koleksi',
      sidebar_playlists: 'PLAYLIST SAYA',
      search_placeholder: 'Mau dengar lagu, artis, atau genre apa?',
      btn_install: 'Pasang App',
      btn_mobile_qr: 'Buka di HP (QR Code)',
      home_greeting_sub: 'Pilihan populer dan mix harianmu.',
      btn_play_hits: 'Putar Top Hits',
      btn_explore: 'Jelajahi',
      trending_title: 'Jelajah Genre & Trending',
      trending_popular: 'Lagu Populer Saat Ini',
      search_empty_title: 'Cari lagu, musisi, atau genre kesukaanmu',
      lib_title: 'Koleksi Musik Anda',
      lib_sub: 'Playlist kustom, lagu disukai, dan riwayat yang tersimpan di perangkat Anda.',
      btn_new_playlist: 'Playlist Baru',
      btn_import_audio: 'Impor Audio / FLAC',
      btn_import_url: 'Impor Spotify / YT',
      btn_export: 'Ekspor',
      btn_import: 'Impor',
      offline_card_title: 'Lagu Offline',
      stat_plays: 'Total Putar',
      stat_unique: 'Lagu Unik',
      stat_liked: 'Disukai',
      top_played_title: 'Paling Sering Diputar',
      recent_played_title: 'Baru Saja Diputar',
      btn_clear_history: 'Bersihkan Riwayat',
      filter_playlist_placeholder: 'Cari lagu di daftar ini...',
      drawer_tab_now: 'Sedang Diputar',
      drawer_tab_lyrics: 'Lirik',
      drawer_tab_queue: 'Antrean',
      btn_lyrics_label: 'Lirik',
      lyrics_placeholder: 'Lirik akan muncul di sini saat lagu diputar...',
      queue_now_playing: 'Sedang Diputar',
      queue_up_next: 'Berikutnya di Antrean',
      queue_save: 'Simpan',
      queue_empty: 'Antrean kosong.',
      fx_title: 'Audio FX & Equalizer',
      fx_sub: 'Atur Speed, Pitch, Reverb, Efek Suara & Tema Warna Album:',
      fx_tab_fx: 'Efek Suara',
      fx_tab_eq: 'Equalizer 5-Band',
      fx_lossless: 'Lossless Audio (Bypass EQ/FX + Bitrate Maks)',
      fx_normalize: 'Normalisasi Volume (Loudness Konsisten)',
      fx_skip_silence: 'Auto-Skip Bagian Hening (Intro/Outro)',
      fx_reset: 'Reset Semua Efek',
      eq_reset: 'Reset EQ',
      theme_title: 'Pilih Tema Tampilan',
      theme_sub: 'Ubah nuansa antarmuka Mirave sesuai gayamu:',
      btn_custom_studio: 'Atur Wallpaper & Tema Custom',
      custom_studio_title: 'Studio Tema Custom',
      sleep_title: 'Pengatur Waktu Tidur',
      sleep_sub: 'Musik akan otomatis berhenti secara perlahan (fade-out):',
      btn_cancel: 'Batal',
      btn_save_playlist: 'Simpan Playlist',
      btn_clear: 'Hapus'
    },
    en: {
      nav_home: 'Home',
      nav_search: 'Search',
      nav_trending: 'Trending',
      nav_library: 'Library',
      nav_liked: 'Liked Songs',
      mobile_nav_home: 'Home',
      mobile_nav_search: 'Search',
      mobile_nav_trending: 'Trending',
      mobile_nav_library: 'Library',
      sidebar_playlists: 'MY PLAYLISTS',
      search_placeholder: 'What song, artist, or genre do you want to hear?',
      btn_install: 'Install App',
      btn_mobile_qr: 'Open on Phone (QR)',
      home_greeting_sub: 'Popular picks and your daily mix.',
      btn_play_hits: 'Play Top Hits',
      btn_explore: 'Explore',
      trending_title: 'Explore Genres & Trending',
      trending_popular: 'Popular Songs Right Now',
      search_empty_title: 'Search for your favorite songs, artists, or genres',
      lib_title: 'Your Music Library',
      lib_sub: 'Custom playlists, liked songs, and offline tracks stored on your device.',
      btn_new_playlist: 'New Playlist',
      btn_import_audio: 'Import Audio / FLAC',
      btn_import_url: 'Import Spotify / YT',
      btn_export: 'Export',
      btn_import: 'Import',
      offline_card_title: 'Offline Songs',
      stat_plays: 'Total Plays',
      stat_unique: 'Unique Tracks',
      stat_liked: 'Liked',
      top_played_title: 'Most Played',
      recent_played_title: 'Recently Played',
      btn_clear_history: 'Clear History',
      filter_playlist_placeholder: 'Search songs in this list...',
      drawer_tab_now: 'Now Playing',
      drawer_tab_lyrics: 'Lyrics',
      drawer_tab_queue: 'Queue',
      btn_lyrics_label: 'Lyrics',
      lyrics_placeholder: 'Lyrics will appear here when a song plays...',
      queue_now_playing: 'Now Playing',
      queue_up_next: 'Up Next',
      queue_save: 'Save',
      queue_empty: 'Queue is empty.',
      fx_title: 'Audio FX & Equalizer',
      fx_sub: 'Adjust Speed, Pitch, Reverb, Sound FX & Album Theme:',
      fx_tab_fx: 'Sound FX',
      fx_tab_eq: '5-Band Equalizer',
      fx_lossless: 'Lossless Audio (Bypass EQ/FX + Max Bitrate)',
      fx_normalize: 'Volume Normalization (Consistent Loudness)',
      fx_skip_silence: 'Auto-Skip Silence (Intro/Outro)',
      fx_reset: 'Reset All FX',
      eq_reset: 'Reset EQ',
      theme_title: 'Choose Display Theme',
      theme_sub: 'Customize Mirave appearance to match your style:',
      btn_custom_studio: 'Configure Wallpaper & Custom Theme',
      custom_studio_title: 'Custom Theme Studio',
      sleep_title: 'Sleep Timer',
      sleep_sub: 'Playback will fade out and stop automatically:',
      btn_cancel: 'Cancel',
      btn_save_playlist: 'Save Playlist',
      btn_clear: 'Clear'
    }
  };

  function getLang() {
    const saved = window.library?.getSettings?.()?.lang;
    return saved === 'en' ? 'en' : 'id';
  }

  function t(key) {
    const lang = getLang();
    return (DICT[lang] && DICT[lang][key]) || DICT.id[key] || key;
  }

  function applyGreeting(code) {
    const greetingEl = document.getElementById('home-greeting-title');
    if (!greetingEl) return;
    const h = new Date().getHours();
    if (code === 'en') {
      greetingEl.textContent = h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening';
    } else {
      greetingEl.textContent = h < 11 ? 'Selamat Pagi' : h < 15 ? 'Selamat Siang' : h < 18 ? 'Selamat Sore' : 'Selamat Malam';
    }
  }

  function applyLanguage(lang = getLang()) {
    const code = lang === 'en' ? 'en' : 'id';
    document.documentElement.lang = code;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (DICT[code][key]) el.textContent = DICT[code][key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      if (DICT[code][key]) el.placeholder = DICT[code][key];
    });

    applyGreeting(code);

    const langBtn = document.getElementById('btn-lang-toggle');
    if (langBtn) {
      langBtn.textContent = code.toUpperCase();
      langBtn.title = code === 'id' ? 'Ganti Bahasa (ID / EN)' : 'Switch Language (EN / ID)';
    }
  }

  function setLang(lang) {
    const code = lang === 'en' ? 'en' : 'id';
    if (window.library) {
      window.library.updateSettings({ lang: code });
    }
    applyLanguage(code);
    return code;
  }

  window.i18n = { t, getLang, setLang, applyLanguage };
})();
