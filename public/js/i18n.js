/**
 * Mirave i18n - Complete Indonesian (id) <-> English (en) Translation Engine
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

  // Exact Indonesian -> English text map for all remaining static & dynamic UI labels
  const EXACT_EN = {
    'Cari': 'Search',
    'Koleksi': 'Library',
    'Home': 'Home',
    'Trending': 'Trending',
    'Memuat lagu trending terbaru...': 'Loading latest trending songs...',
    'Hasil Pencarian': 'Search Results',
    'untuk fokus cepat).': 'for quick focus).',
    'Mencari di mesin musik...': 'Searching music engine...',
    'Trending & Kategori Populer': 'Trending & Popular Categories',
    'Top 50 Indonesia': 'Top 50 Indonesia',
    'Lagu Galau & Sad': 'Sad & Heartbreak',
    'Fokus & Lofi': 'Focus & Lofi',
    'Nostalgia 90s-2000s': '90s–2000s Nostalgia',
    'Memuat daftar lagu populer...': 'Loading popular songs...',
    '0 lagu tersimpan': '0 saved songs',
    'Putar beberapa lagu untuk melihat statistik favorit Anda.': 'Play a few songs to see your favorite stats.',
    'Belum ada riwayat lagu yang diputar.': 'No playback history yet.',
    'Lagu yang Disukai': 'Liked Songs',
    'Koleksi lagu favorit pilihan Anda': 'Your collection of favorite songs',
    '0 lagu': '0 songs',
    'Urutan Asli': 'Original Order',
    'Judul (A–Z)': 'Title (A–Z)',
    'Artis (A–Z)': 'Artist (A–Z)',
    'ARTIS': 'ARTIST',
    'Artis': 'Artist',
    'Lagu populer dan rilisan terbaik': 'Popular tracks and top releases',
    'Pilih Lagu': 'Select a Song',
    'AUDIO AKTIF': 'AUDIO ACTIVE',
    'PENYETELAN SUARA (EQ)': 'SOUND TUNING (EQ)',
    'Vokal Jernih': 'Vocal Clarity',
    'Bagikan': 'Share',
    'Lirik': 'Lyrics',
    'Gelombang': 'Waveform',
    'BERIKUTNYA DI ANTREAN': 'UP NEXT IN QUEUE',
    'Antrean Selesai': 'End of Queue',
    'Pilih lagu untuk menambah': 'Select a song to add',
    'Sedang Diputar': 'Now Playing',
    'Berikutnya di Antrean': 'Up Next',
    'Simpan': 'Save',
    'Bersihkan': 'Clear',
    'Antrean kosong.': 'Queue is empty.',
    'Antrean': 'Queue',
    'Tidur': 'Sleep',
    'Vokal': 'Vocal',
    'CARD SOUND AKTIF': 'SOUND CARD ACTIVE',
    'MEMUTAR LAGU': 'NOW PLAYING',
    'Buka Pemutar Musik di HP': 'Open Music Player on Phone',
    'Scan QR code ini pakai kamera HP kamu (pastikan terhubung ke Wi-Fi yang sama):': 'Scan this QR code with your phone camera (ensure same Wi-Fi):',
    'Salin': 'Copy',
    'Panduan Aplikasi HP:': 'Mobile App Guide:',
    'Buat Playlist Baru': 'Create New Playlist',
    'Beri nama playlist koleksi lagu favoritmu:': 'Name your new favorite playlist:',
    'Batal': 'Cancel',
    'Simpan Playlist': 'Save Playlist',
    'Impor Playlist Spotify / YouTube': 'Import Spotify / YouTube Playlist',
    'Impor Sekarang': 'Import Now',
    'Tambahkan ke Playlist': 'Add to Playlist',
    'Pilih playlist tujuan untuk lagu ini:': 'Choose a destination playlist for this song:',
    'Atur Speed, Pitch, Reverb, Efek Suara & Tema Warna Album:': 'Adjust Speed, Pitch, Reverb, Sound FX & Album Theme:',
    'Efek & Speed/Pitch': 'FX & Speed/Pitch',
    'Kecepatan (Speed)': 'Playback Speed',
    'Nada (Pitch)': 'Pitch Shift',
    'Reverb (Gema)': 'Reverb',
    'Durasi Gema (Decay)': 'Reverb Decay',
    'Filter Lo-Fi (Low-Pass)': 'Lo-Fi Filter (Low-Pass)',
    'Mode Vinyl / Tape (Link Speed & Pitch)': 'Vinyl / Tape Mode (Link Speed & Pitch)',
    'Background Warna Album Dinamis': 'Dynamic Album Ambient Background',
    'Crossfade Antar Lagu': 'Track Crossfade',
    'Mati': 'Off',
    '2 dtk': '2s',
    '4 dtk': '4s',
    '6 dtk': '6s',
    'Reset Semua Efek': 'Reset All FX',
    'Pengatur Waktu Tidur': 'Sleep Timer',
    'Musik akan otomatis berhenti secara perlahan (fade-out):': 'Playback will fade out and stop automatically:',
    'Matikan Timer': 'Turn Off Timer',
    '15 Menit': '15 Minutes',
    '30 Menit': '30 Minutes',
    '45 Menit': '45 Minutes',
    '1 Jam': '1 Hour',
    'Akhir Lagu Ini': 'End of Track',
    'Pilih Tema Tampilan': 'Choose Display Theme',
    'Ubah nuansa antarmuka Mirave sesuai gayamu:': 'Customize Mirave appearance to match your style:',
    'Gelap dinamis & ambient album': 'Dynamic dark & album ambient',
    'Hitam pekat #000 hemat layar': 'Pure #000 black for OLED screens',
    'Kaca transparan & orb cahaya': 'Translucent glass & light orbs',
    'Kaca frosted halus & hairline': 'Smooth frosted glass & hairlines',
    'Material You tonal & kapsul': 'Material You tonal & wave',
    'Komik': 'Comic',
    'Pop-art tinta tebal & halftone': 'Pop-art bold ink & halftone',
    'Gambar statis, GIF/Video live, atur blur & warna': 'Static image, live GIF/Video, blur & color controls',
    'Atur Wallpaper & Tema Custom': 'Configure Wallpaper & Custom Theme',
    'Putar/Jeda': 'Play/Pause',
    'Acak': 'Shuffle',
    'Ulangi': 'Repeat',
    'Zoom Lirik': 'Zoom Lyrics',
    'Sukai': 'Like',
    'Studio Tema Custom': 'Custom Theme Studio',
    'Pasang wallpaper statis (JPG/PNG/GIF) atau live video (MP4/WebM), lalu atur blur & tampilannya:': 'Set a static image (JPG/PNG/GIF) or live video (MP4/WebM), then adjust blur & appearance:',
    'Pilih Gambar / GIF': 'Choose Image / GIF',
    'Pilih Video Live (MP4/WebM)': 'Choose Live Video (MP4/WebM)',
    'Hapus': 'Clear',
    'Pasang': 'Apply',
    'Belum ada wallpaper terpasang (menggunakan gradien default).': 'No wallpaper set (using default gradient).',
    'Blur Panel Kaca': 'Glass Panel Blur',
    'Kegelapan Panel (Opacity)': 'Panel Darkness (Opacity)',
    'Kecerahan Wallpaper': 'Wallpaper Brightness',
    'Saturasi Wallpaper': 'Wallpaper Saturation',
    'Kelengkungan Sudut (Radius)': 'Corner Radius',
    'Warna Aksen Custom': 'Custom Accent Color',
    'Sinkronkan Aksen dengan Wallpaper': 'Sync Accent with Wallpaper',
    'Ikuti Warna Album Saat Diputar': 'Follow Album Color When Playing',
    'Reset Pengaturan': 'Reset Settings',
    'Selesai': 'Done',
    'Opsi Lagu': 'Track Options',
    'Pilih tindakan untuk lagu ini': 'Choose an action for this track',
    'Lihat Halaman Artis': 'View Artist Page',
    'Unduh Audio (.m4a)': 'Save Offline / Download',
    'Salin Info Lagu': 'Copy Track Info',
    'Pasang Aplikasi Mirave': 'Install Mirave App',
    'Layar kunci, tanpa iklan & selalu siap putar': 'Lockscreen controls, ad-free & always ready',
    'Pasang Mirave di iPhone / iPad': 'Install Mirave on iPhone / iPad',
    'Jadikan aplikasi di layar utama tanpa batas': 'Add as a full-screen app on your home screen',
    'Saya Mengerti': 'Got It',
    'Putar Otomatis • Lagu Serupa': 'Autoplay • Similar Songs',
    'Mencari lirik lagu...': 'Searching for lyrics...',
    'Lirik tidak ditemukan untuk lagu ini.': 'Lyrics not found for this song.',
    'Gagal memuat lirik.': 'Failed to load lyrics.',
    'Yang Mungkin Anda Suka': 'Made For You',
    'Diracik dari artis & genre favoritmu': 'Crafted from your favorite artists & genres',
    'Putar Album': 'Play Album',
    'Perbarui': 'Refresh',
    'Putar Semua': 'Play All',
    'Mencari lagu artis...': 'Searching artist tracks...',
    'Tidak ditemukan lagu untuk artis ini.': 'No tracks found for this artist.',
    'Gagal memuat lagu artis.': 'Failed to load artist tracks.',
    'Lagu Offline & Audio Lokal': 'Offline Songs & Local Audio',
    'Akhir Antrean': 'End of Queue',
    'Pilih lagu untuk menambah antrean': 'Select a song to add to queue',
    'Antrean selesai atau kosong.': 'Queue is empty or finished.',
    'Tidak ada lagu yang sedang diputar.': 'No song is currently playing.',
    'Terjadi kesalahan saat mencari lagu.': 'An error occurred while searching.',
    'Playlist ini masih kosong. Cari lagu atau impor audio lokal untuk memutarnya di sini!': 'This playlist is empty. Search for songs or import local audio to play here!',
    'Belum ada lagu yang disukai. Klik ikon hati pada lagu untuk menambahkannya ke sini!': 'No liked songs yet. Click the heart icon on any song to add it here!',
    'Belum ada lagu offline. Klik tombol unduh pada lagu mana saja atau impor file FLAC/MP3/WAV dari perangkat Anda.': 'No offline songs yet. Click the download icon on any track or import FLAC/MP3/WAV files from your device.'
  };

  const PLACEHOLDER_EN = {
    'Cari lagu di daftar ini...': 'Search songs in this list...',
    'Nama playlist...': 'Playlist name...',
    'https://open.spotify.com/playlist/...': 'https://open.spotify.com/playlist/...',
    'Tempel URL gambar atau video (.mp4/.webm)...': 'Paste image or video (.mp4/.webm) URL...'
  };

  const TITLE_EN = {
    'Impor Playlist dari Spotify / YouTube': 'Import Playlist from Spotify / YouTube',
    'Buat Playlist': 'Create Playlist',
    'Kembali': 'Back',
    'Maju': 'Forward',
    'Hapus': 'Clear',
    'Pasang Aplikasi Mirave di HP / PC': 'Install Mirave App on Phone / PC',
    'Klik untuk ganti engine': 'Click to switch engine',
    'Ganti Bahasa (ID / EN)': 'Switch Language (ID / EN)',
    'Pilih Tema Tampilan': 'Choose Display Theme',
    'Sambungkan ke HP': 'Connect to Phone',
    'Segarkan trending & rekomendasi': 'Refresh trending & recommendations',
    'Impor file audio lokal (FLAC, WAV, MP3, M4A) untuk diputar offline': 'Import local audio files (FLAC, WAV, MP3, M4A) for offline playback',
    'Impor Playlist dari link Spotify atau YouTube': 'Import Playlist from Spotify or YouTube link',
    'Ekspor Cadangan Playlist ke File': 'Export Playlist Backup to File',
    'Impor Playlist dari File': 'Import Playlist from File',
    'Putar Semua Lagu Offline': 'Play All Offline Songs',
    'Hapus semua riwayat putar': 'Clear all playback history',
    'Putar Acak': 'Shuffle Play',
    'Ubah Nama Playlist': 'Rename Playlist',
    'Ubah Foto Playlist': 'Change Playlist Cover',
    'Reset Foto Playlist': 'Reset Playlist Cover',
    'Hapus Playlist': 'Delete Playlist',
    'Simpan Playlist untuk Putar Offline': 'Save Playlist for Offline Playback',
    'Tambah File Audio Lokal / FLAC ke Playlist': 'Add Local Audio / FLAC Files to Playlist',
    'Urutkan lagu': 'Sort songs',
    'Putar Semua Lagu Artis': 'Play All Artist Songs',
    'Keluar Fullscreen (Esc)': 'Exit Fullscreen (Esc)',
    'Zoom Card & Lirik (Mode Apple Music)': 'Zoom Card & Lyrics (Apple Music Mode)',
    'Tutup': 'Close',
    'Sukai': 'Like',
    'Opsi': 'Options',
    'Salin Info Lagu': 'Copy Track Info',
    'Buka Lirik': 'Open Lyrics',
    'Ganti Mode Visualizer': 'Switch Visualizer Mode',
    'Putar Sekarang': 'Play Now',
    'Sesuaikan sinkronisasi lirik (- / + 0.5 detik)': 'Adjust lyrics sync (- / + 0.5s)',
    'Reset offset lirik': 'Reset lyrics offset',
    'Perbesar Card & Lirik seperti Apple Music': 'Expand Card & Lyrics like Apple Music',
    'Simpan Antrean sebagai Playlist Baru': 'Save Queue as New Playlist',
    'Muat Ulang / Racik Ulang Antrean': 'Refresh / Rebuild Queue',
    'Acak': 'Shuffle',
    'Sebelumnya': 'Previous',
    'Putar / Jeda': 'Play / Pause',
    'Berikutnya': 'Next',
    'Ulangi': 'Repeat',
    'Audio Aktif': 'Audio Active',
    'Sukai Lagu': 'Like Song',
    'Acak Lagu (Shuffle)': 'Shuffle',
    'Lagu Sebelumnya': 'Previous Track',
    'Putar/Jeda': 'Play/Pause',
    'Lagu Berikutnya': 'Next Track',
    'Ulangi (Repeat)': 'Repeat',
    'Sedang Diputar (Sound Card)': 'Now Playing (Sound Card)',
    'Lirik Lagu': 'Lyrics',
    'Daftar Antrean': 'Queue',
    'Equalizer & Efek Suara': 'Equalizer & Sound FX',
    'Pengatur Waktu Tidur (Sleep Timer)': 'Sleep Timer',
    'Bisu/Suara': 'Mute/Unmute',
    'Efek Suara (Speed, Pitch, Reverb)': 'Sound FX (Speed, Pitch, Reverb)',
    'Hubungkan Speed dan Pitch (Mode Vinyl/Tape)': 'Link Speed & Pitch (Vinyl/Tape Mode)',
    'Hapus Wallpaper': 'Remove Wallpaper',
    'Putar Berikutnya': 'Play Next',
    'Simpan untuk Putar Offline': 'Save for Offline Playback',
    'Tersimpan Offline (klik untuk ekspor file)': 'Saved Offline (click to export file)',
    'Putar': 'Play',
    'Sukai lagu': 'Like song',
    'Putar Playlist': 'Play Playlist',
    'Klik untuk tampilan Fullscreen Apple Music': 'Click for Apple Music Fullscreen view'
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

  function walkAndTranslateTextNodes(root, code) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') continue;
      if (parent.hasAttribute('data-i18n')) continue;

      if (node._miraveOrig === undefined) {
        node._miraveOrig = node.nodeValue;
      }
      const orig = node._miraveOrig;
      const trimmed = orig.trim();
      if (!trimmed) continue;

      if (code === 'en') {
        if (EXACT_EN[trimmed]) {
          node.nodeValue = orig.replace(trimmed, EXACT_EN[trimmed]);
        } else {
          let translated = trimmed;
          if (/^Mix Personal • \d+ lagu$/.test(trimmed)) {
            translated = trimmed.replace(/^Mix Personal • (\d+) lagu$/, 'Personal Mix • $1 songs');
          } else if (/^\d+ lagu • [\d.]+ MB$/.test(trimmed)) {
            translated = trimmed.replace(/^(\d+) lagu • ([\d.]+ MB)$/, '$1 songs • $2');
          } else if (/^\d+ lagu$/.test(trimmed)) {
            translated = trimmed.replace(/^(\d+) lagu$/, '$1 songs');
          } else if (/^Diputar offline dari penyimpanan perangkat \((.+)\)\.$/.test(trimmed)) {
            translated = trimmed.replace(/^Diputar offline dari penyimpanan perangkat \((.+)\)\.$/, 'Playing offline from device storage ($1).');
          } else if (/^Audio (.+) • Streaming langsung dari (.+) tanpa iklan\.$/.test(trimmed)) {
            translated = trimmed.replace(/^Audio (.+) • Streaming langsung dari (.+) tanpa iklan\.$/, 'Audio $1 • Streaming directly from $2 ad-free.');
          } else if (/^Dibuat pada /.test(trimmed)) {
            translated = trimmed.replace(/^Dibuat pada /, 'Created on ');
          }
          if (translated !== trimmed) {
            node.nodeValue = orig.replace(trimmed, translated);
          }
        }
      } else {
        node.nodeValue = orig;
      }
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

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
      if (el.hasAttribute('data-i18n-placeholder')) return;
      if (el.dataset.i18nOrigPh === undefined) {
        el.dataset.i18nOrigPh = el.placeholder;
      }
      const origPh = el.dataset.i18nOrigPh;
      el.placeholder = (code === 'en' && PLACEHOLDER_EN[origPh]) ? PLACEHOLDER_EN[origPh] : origPh;
    });

    document.querySelectorAll('[title]').forEach((el) => {
      if (el.id === 'btn-lang-toggle') return;
      if (el.dataset.i18nOrigTitle === undefined) {
        el.dataset.i18nOrigTitle = el.getAttribute('title') || '';
      }
      const origTitle = el.dataset.i18nOrigTitle;
      if (!origTitle) return;
      el.setAttribute('title', (code === 'en' && TITLE_EN[origTitle]) ? TITLE_EN[origTitle] : origTitle);
    });

    walkAndTranslateTextNodes(document.getElementById('app'), code);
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

  function tr(idText, enText) {
    return getLang() === 'en' ? enText : idText;
  }

  window.i18n = { t, tr, getLang, setLang, applyLanguage };
})();
