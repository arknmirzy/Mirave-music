/**
 * Mirave i18n - Indonesian (id) & English (en) Language Switcher
 */
(function () {
  const DICT = {
    id: {
      nav_home: 'Beranda',
      nav_trending: 'Trending',
      nav_library: 'Koleksi',
      nav_liked: 'Lagu yang Disukai',
      search_placeholder: 'Mau dengar lagu, artis, atau genre apa?',
      btn_install: 'Pasang App',
      btn_mobile_qr: 'Buka di HP (QR Code)',
      home_greeting_sub: 'Pilihan populer dan mix harianmu.',
      btn_play_hits: 'Putar Top Hits',
      btn_explore: 'Jelajah Genre',
      trending_title: 'Jelajah Genre & Trending',
      trending_popular: 'Lagu Populer Saat Ini',
      lib_title: 'Koleksi Musik Anda',
      lib_sub: 'Playlist kustom, lagu disukai, dan riwayat yang tersimpan di perangkat Anda.',
      btn_new_playlist: 'Playlist Baru',
      btn_import_audio: 'Impor Audio / FLAC',
      btn_import_url: 'Impor Spotify / YT',
      btn_export: 'Ekspor',
      btn_import: 'Impor',
      offline_card_title: 'Lagu Offline',
      drawer_tab_now: 'Sedang Diputar',
      drawer_tab_lyrics: 'Lirik',
      drawer_tab_queue: 'Antrean',
      fx_title: 'Audio FX & Equalizer',
      fx_tab_fx: 'Efek Suara',
      fx_tab_eq: 'Equalizer 5-Band',
      fx_lossless: 'Lossless Audio (Bypass EQ/FX + Bitrate Maks)',
      fx_normalize: 'Normalisasi Volume (Loudness Konsisten)',
      fx_skip_silence: 'Auto-Skip Bagian Hening (Intro/Outro)',
      fx_reset: 'Reset Semua Efek',
      eq_reset: 'Reset EQ',
      theme_title: 'Pilih Tema Tampilan',
      theme_sub: 'Ubah nuansa antarmuka Mirave sesuai gayamu:',
      sleep_title: 'Pengatur Waktu Tidur',
      sleep_sub: 'Musik akan otomatis berhenti secara perlahan (fade-out):'
    },
    en: {
      nav_home: 'Home',
      nav_trending: 'Trending',
      nav_library: 'Library',
      nav_liked: 'Liked Songs',
      search_placeholder: 'What song, artist, or genre do you want to hear?',
      btn_install: 'Install App',
      btn_mobile_qr: 'Open on Phone (QR)',
      home_greeting_sub: 'Popular picks and your daily mix.',
      btn_play_hits: 'Play Top Hits',
      btn_explore: 'Explore Genres',
      trending_title: 'Explore Genres & Trending',
      trending_popular: 'Popular Songs Right Now',
      lib_title: 'Your Music Library',
      lib_sub: 'Custom playlists, liked songs, and offline tracks stored on your device.',
      btn_new_playlist: 'New Playlist',
      btn_import_audio: 'Import Audio / FLAC',
      btn_import_url: 'Import Spotify / YT',
      btn_export: 'Export',
      btn_import: 'Import',
      offline_card_title: 'Offline Songs',
      drawer_tab_now: 'Now Playing',
      drawer_tab_lyrics: 'Lyrics',
      drawer_tab_queue: 'Queue',
      fx_title: 'Audio FX & Equalizer',
      fx_tab_fx: 'Sound FX',
      fx_tab_eq: '5-Band Equalizer',
      fx_lossless: 'Lossless Audio (Bypass EQ/FX + Max Bitrate)',
      fx_normalize: 'Volume Normalization (Consistent Loudness)',
      fx_skip_silence: 'Auto-Skip Silence (Intro/Outro)',
      fx_reset: 'Reset All FX',
      eq_reset: 'Reset EQ',
      theme_title: 'Choose Display Theme',
      theme_sub: 'Customize Mirave appearance to match your style:',
      sleep_title: 'Sleep Timer',
      sleep_sub: 'Playback will fade out and stop automatically:'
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
