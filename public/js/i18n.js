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
    'VOKAL JERNIH': 'VOCAL CLARITY',
    'Diputar dari SoundCloud': 'Playing from SoundCloud',
    'Buka Lirik': 'Open Lyrics',
    'Ganti Mode Visualizer': 'Switch Visualizer Mode',
    'Putar Sekarang': 'Play Now',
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
    'Di Chrome Android atau Safari iOS, buka menu lalu klik': 'In Android Chrome or iOS Safari, open the menu and tap',
    'agar berjalan seperti aplikasi native berlayar penuh tanpa bilah peramban.': 'to run like a full-screen native app without browser bars.',
    'Sedang Diputar (Sound Card)': 'Now Playing (Sound Card)',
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
    'Bagikan Lagu': 'Share Track',
    'Salin Link': 'Copy Link',
    'Salin Info': 'Copy Info',
    'Link lagu disalin ke clipboard!': 'Track link copied to clipboard!',
    'Coba Muat Ulang Lirik': 'Retry Lyrics',
    'Loop dimatikan': 'Loop off',
    'Loop semua antrean aktif': 'Loop all queue enabled',
    'Loop 1 lagu aktif': 'Loop 1 track enabled',
    'Acak lagu (Shuffle) aktif': 'Shuffle enabled',
    'Acak lagu dimatikan': 'Shuffle disabled',
    'Info lagu disalin ke clipboard!': 'Track info copied to clipboard!',
    'Gagal memutar audio. Coba lagu lain.': 'Failed to play audio. Try another track.',
    'Lagu ini sedang diputar.': 'This track is already playing.',
    'Pengatur waktu tidur dinonaktifkan.': 'Sleep timer disabled.',
    'Musik akan berhenti setelah lagu ini selesai.': 'Music will stop after this track.',
    'Waktu tidur aktif: musik berhenti setelah lagu selesai.': 'Sleep timer active: music stopped after track ended.',
    'Belum ada lagu yang disukai.': 'No liked songs yet.',
    'Daftar lagu masih kosong.': 'Track list is still empty.',
    'Ditambahkan ke Lagu yang Disukai': 'Added to Liked Songs',
    'Dihapus dari Lagu yang Disukai': 'Removed from Liked Songs',
    'Playlist ini masih kosong.': 'This playlist is empty.',
    'Playlist dihapus.': 'Playlist deleted.',
    'Foto playlist direset ke default.': 'Playlist cover reset to default.',
    'Alamat URL disalin ke clipboard!': 'URL copied to clipboard!',
    'Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.': 'Custom Wallpaper is only available on PC/Desktop.',
    'Fitur Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.': 'Custom Wallpaper is only available on PC/Desktop.',
    'Speed & Pitch terhubung (Mode Vinyl).': 'Speed & Pitch linked (Vinyl Mode).',
    'Speed & Pitch terpisah.': 'Speed & Pitch unlinked.',
    'Normalisasi volume aktif.': 'Volume normalization enabled.',
    'Normalisasi volume dimatikan.': 'Volume normalization disabled.',
    'Auto-Skip bagian hening aktif.': 'Auto-skip silence enabled.',
    'Auto-Skip bagian hening dimatikan.': 'Auto-skip silence disabled.',
    'Equalizer 5-Band direset ke 0 dB.': '5-Band Equalizer reset to 0 dB.',
    'Crossfade dimatikan.': 'Crossfade disabled.',
    'Lagu dihapus dari playlist.': 'Track removed from playlist.',
    'Masukkan URL gambar atau video terlebih dahulu.': 'Please enter an image or video URL first.',
    'Wallpaper URL berhasil dipasang!': 'Wallpaper URL applied!',
    'Wallpaper dihapus.': 'Wallpaper removed.',
    'Pengaturan tema custom direset.': 'Custom theme settings reset.',
    'Wallpaper diterapkan (sesi aktif).': 'Wallpaper applied (current session).',
    'Beranda diperbarui dengan lagu trending terbaru!': 'Home updated with latest trending tracks!',
    'Gagal menyimpan lagu offline. Periksa koneksi internet.': 'Failed to save offline track. Check your internet connection.',
    'Gagal mengimpor file. Format tidak valid.': 'Failed to import file. Invalid format.',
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
    'Mix pilihan lagu populer lintas genre': 'Curated mix of popular tracks across genres',
    'Tangga lagu populer dunia saat ini': 'Top global trending charts right now',
    'Pop, R&B, K-Pop & Indie pilihan': 'Selected Pop, R&B, K-Pop & Indie picks',
    'Lagu yang sedang ramai di Indonesia': 'Trending songs in Indonesia right now',
    'R&B, Soul & Indie santai': 'Chill R&B, Soul & Indie vibes',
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
    'Belum ada lagu offline. Klik tombol unduh pada lagu mana saja atau impor file FLAC/MP3/WAV dari perangkat Anda.': 'No offline songs yet. Click the download icon on any track or import FLAC/MP3/WAV files from your device.',
    'Memuat lagu...': 'Loading tracks...',
    'Gagal memuat lagu kategori.': 'Failed to load category tracks.',
    'Gagal memuat rekomendasi musik. Periksa koneksi internet Anda.': 'Failed to load music recommendations. Check your internet connection.',
    'Daftar lagu masih kosong.': 'Track list is empty.',
    'Koleksi seluruh lagu favorit Anda yang tersimpan di perangkat ini.': 'Collection of all your favorite tracks stored on this device.',
    'Artis Tidak Diketahui': 'Unknown Artist',
    'Meracik antrean lagu serupa...': 'Building similar tracks queue...',
    'Gagal memuat QR': 'Failed to load QR',
    'Terjadi kesalahan saat mencari lagu.': 'An error occurred while searching for songs.',
    'Belum ada lagu ditemukan untuk kategori ini.': 'No tracks found for this category.',
    'Berhenti setelah lagu ini selesai': 'Stop after this song finishes',
    'YouTube Music (Lagu & Album)': 'YouTube Music (Songs & Albums)',
    'Buka menu browser (Titik 3) lalu pilih': 'Open browser menu (⋮) and select',
    'Beranda diperbarui dengan lagu trending terbaru!': 'Home refreshed with the latest trending tracks!',
    'Ditambahkan ke Lagu yang Disukai': 'Added to Liked Songs',
    'Dihapus dari Lagu yang Disukai': 'Removed from Liked Songs',
    'Memuat ulang audio...': 'Reloading audio...',
    'Gagal memutar audio. Memutar lagu berikutnya...': 'Failed to play audio. Playing next track...',
    'Gagal memutar audio. Coba lagu lain.': 'Failed to play audio. Try another track.',
    'Waktu tidur aktif: musik berhenti setelah lagu selesai.': 'Sleep timer active: music will stop after this track.',
    'Lagu ini sedang diputar.': 'This song is already playing.',
    'Ulangi: Mati': 'Repeat: Off',
    'Ulangi: Semua Antrean': 'Repeat: All Queue',
    'Ulangi: 1 Lagu (Loop)': 'Repeat: 1 Song (Loop)',
    'Loop semua antrean aktif': 'Repeat all queue enabled',
    'Loop 1 lagu aktif': 'Repeat 1 song enabled',
    'Acak lagu (Shuffle) aktif': 'Shuffle enabled',
    'Acak lagu dimatikan': 'Shuffle disabled',
    'Pengatur waktu tidur dinonaktifkan.': 'Sleep timer turned off.',
    'Musik akan berhenti setelah lagu ini selesai.': 'Music will stop after this song finishes.',
    'Info lagu disalin ke clipboard!': 'Track info copied to clipboard!',
    'Mirave berhasil dipasang di layar utama perangkat Anda!': 'Mirave has been installed on your home screen!',
    'Koneksi internet terhubung kembali.': 'Internet connection restored.',
    'Koneksi terputus. Mode offline aktif.': 'Connection lost. Offline mode active.',
    'Memasang Mirave di perangkat Anda...': 'Installing Mirave on your device...',
    'Tema Default aktif.': 'Default theme active.',
    'Tema True OLED aktif!': 'True OLED theme active!',
    'Tema Liquid Glass aktif!': 'Liquid Glass theme active!',
    'Tema Material You aktif!': 'Material You theme active!',
    'Tema Komik Pop-Art aktif!': 'Comic Pop-Art theme active!',
    'Tema Custom Wallpaper aktif!': 'Custom Wallpaper theme active!',
    'Tema diperbarui.': 'Theme updated.',
    'Foto playlist berhasil diperbarui!': 'Playlist cover updated!',
    'Gagal memproses gambar.': 'Failed to process image.',
    'Putar lagu terlebih dahulu untuk meracik antrean.': 'Play a song first to build the queue.',
    'Antrean radio diracik ulang!': 'Radio queue refreshed!',
    'Urutan antrean diperbarui!': 'Queue order updated!',
    'Antrean masih kosong.': 'Queue is empty.',
    'Antrean dibersihkan.': 'Queue cleared.',
    'Putar lagu terlebih dahulu.': 'Play a song first.',
    'Belum ada lagu offline yang tersimpan.': 'No offline songs saved yet.',
    'Masukkan link playlist Spotify atau YouTube terlebih dahulu.': 'Please enter a Spotify or YouTube playlist link first.',
    'Mengambil daftar lagu & mencocokkan stream...': 'Fetching track list & matching streams...',
    'Gagal mengimpor playlist.': 'Failed to import playlist.',
    'Playlist Impor': 'Imported Playlist',
    'Riwayat putar sudah kosong.': 'Playback history is already empty.',
    'Riwayat putar dibersihkan.': 'Playback history cleared.',
    'Semua efek suara direset ke Normal.': 'All sound effects reset to Normal.',
    'All sound effects reset to Normal.': 'All sound effects reset to Normal.',
    'Cadangan playlist berhasil diekspor!': 'Playlist backup exported!',
    'Lihat halaman artis': 'View artist page',
    'Tempel link playlist publik dari': 'Paste a public playlist link from',
    'atau': 'or',
    'Masukkan link playlist Spotify atau YouTube.': 'Please enter a Spotify or YouTube playlist link.',
    'Ketik judul di kolom atas untuk mulai mendengarkan secara instan (tekan': 'Type a title in the search bar above to listen instantly (press',
    'Gulir menu ke bawah lalu pilih': 'Scroll down the menu and select',
    '"Tambahkan ke Layar Utama" (Add to Home Screen)': '"Add to Home Screen"',
    'Ketuk': 'Tap',
    '"Tambah"': '"Add"',
    'di pojok kanan atas. Buka Mirave dari homescreen HP Anda!': 'in the top-right corner. Open Mirave from your phone home screen!'
  };

  const PLACEHOLDER_EN = {
    'Cari lagu di daftar ini...': 'Search songs in this list...',
    'Nama playlist...': 'Playlist name...',
    'https://open.spotify.com/playlist/...': 'https://open.spotify.com/playlist/...',
    'https://open.spotify.com/playlist/... atau https://youtube.com/playlist?list=...': 'https://open.spotify.com/playlist/... or https://youtube.com/playlist?list=...',
    'Nama playlist (opsional, otomatis jika kosong)': 'Playlist name (optional, auto if empty)',
    'Misal: Lagu Santai Malam, Kerja Fokus...': 'e.g. Late Night Chill, Deep Focus...',
    'Tempel URL gambar atau video (.mp4/.webm)...': 'Paste image or video (.mp4/.webm) URL...',
    'Atau tempel URL gambar / video (.mp4 / .gif / .jpg)...': 'Or paste image / video (.mp4 / .gif / .jpg) URL...'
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
    'Bagikan Lagu': 'Share Track',
    'Salin Link': 'Copy Link',
    'Salin Info': 'Copy Info',
    'Link lagu disalin ke clipboard!': 'Track link copied to clipboard!',
    'Coba Muat Ulang Lirik': 'Retry Lyrics',
    'Loop dimatikan': 'Loop off',
    'Loop semua antrean aktif': 'Loop all queue enabled',
    'Loop 1 lagu aktif': 'Loop 1 track enabled',
    'Acak lagu (Shuffle) aktif': 'Shuffle enabled',
    'Acak lagu dimatikan': 'Shuffle disabled',
    'Info lagu disalin ke clipboard!': 'Track info copied to clipboard!',
    'Gagal memutar audio. Coba lagu lain.': 'Failed to play audio. Try another track.',
    'Lagu ini sedang diputar.': 'This track is already playing.',
    'Pengatur waktu tidur dinonaktifkan.': 'Sleep timer disabled.',
    'Musik akan berhenti setelah lagu ini selesai.': 'Music will stop after this track.',
    'Waktu tidur aktif: musik berhenti setelah lagu selesai.': 'Sleep timer active: music stopped after track ended.',
    'Belum ada lagu yang disukai.': 'No liked songs yet.',
    'Daftar lagu masih kosong.': 'Track list is still empty.',
    'Ditambahkan ke Lagu yang Disukai': 'Added to Liked Songs',
    'Dihapus dari Lagu yang Disukai': 'Removed from Liked Songs',
    'Playlist ini masih kosong.': 'This playlist is empty.',
    'Playlist dihapus.': 'Playlist deleted.',
    'Foto playlist direset ke default.': 'Playlist cover reset to default.',
    'Alamat URL disalin ke clipboard!': 'URL copied to clipboard!',
    'Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.': 'Custom Wallpaper is only available on PC/Desktop.',
    'Fitur Custom Wallpaper hanya tersedia untuk perangkat PC/Desktop.': 'Custom Wallpaper is only available on PC/Desktop.',
    'Speed & Pitch terhubung (Mode Vinyl).': 'Speed & Pitch linked (Vinyl Mode).',
    'Speed & Pitch terpisah.': 'Speed & Pitch unlinked.',
    'Normalisasi volume aktif.': 'Volume normalization enabled.',
    'Normalisasi volume dimatikan.': 'Volume normalization disabled.',
    'Auto-Skip bagian hening aktif.': 'Auto-skip silence enabled.',
    'Auto-Skip bagian hening dimatikan.': 'Auto-skip silence disabled.',
    'Equalizer 5-Band direset ke 0 dB.': '5-Band Equalizer reset to 0 dB.',
    'Crossfade dimatikan.': 'Crossfade disabled.',
    'Lagu dihapus dari playlist.': 'Track removed from playlist.',
    'Masukkan URL gambar atau video terlebih dahulu.': 'Please enter an image or video URL first.',
    'Wallpaper URL berhasil dipasang!': 'Wallpaper URL applied!',
    'Wallpaper dihapus.': 'Wallpaper removed.',
    'Pengaturan tema custom direset.': 'Custom theme settings reset.',
    'Wallpaper diterapkan (sesi aktif).': 'Wallpaper applied (current session).',
    'Beranda diperbarui dengan lagu trending terbaru!': 'Home updated with latest trending tracks!',
    'Gagal menyimpan lagu offline. Periksa koneksi internet.': 'Failed to save offline track. Check your internet connection.',
    'Gagal mengimpor file. Format tidak valid.': 'Failed to import file. Invalid format.',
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
    'Klik untuk tampilan Fullscreen Apple Music': 'Click for Apple Music Fullscreen view',
    'Hapus dari riwayat': 'Remove from history',
    'Hapus dari antrean': 'Remove from queue',
    'YouTube Music (Official Releases & Album Tracks)': 'YouTube Music (Official Releases & Album Tracks)',
    'YouTube Standard (Covers, Live & Remixes)': 'YouTube Standard (Covers, Live & Remixes)',
    'SoundCloud (Indie, DJ & Remix)': 'SoundCloud (Indie, DJ & Remix)'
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

  function translateDynamicEn(trimmed) {
    if (EXACT_EN[trimmed]) return EXACT_EN[trimmed];
    if (/^Mix Personal • \d+ lagu$/.test(trimmed)) {
      return trimmed.replace(/^Mix Personal • (\d+) lagu$/, 'Personal Mix • $1 songs');
    }
    if (/^Diracik dari /.test(trimmed)) {
      return trimmed
        .replace(/^Diracik dari /, 'Crafted from ')
        .replace(/\bArtis:/g, 'Artists:')
        .replace(/\bGenre:/g, 'Genres:');
    }
    if (/^\d+ lagu tersimpan$/.test(trimmed)) {
      return trimmed.replace(/^(\d+) lagu tersimpan$/, '$1 saved songs');
    }
    if (/^\d+ lagu • [\d.]+ MB$/.test(trimmed)) {
      return trimmed.replace(/^(\d+) lagu • ([\d.]+ MB)$/, '$1 songs • $2');
    }
    if (/^\d+ lagu$/.test(trimmed)) {
      return trimmed.replace(/^(\d+) lagu$/, '$1 songs');
    }
    if (/^\d+x diputar$/.test(trimmed)) {
      return trimmed.replace(/^(\d+)x diputar$/, '$1 plays');
    }
    if (/^Sisa waktu: /.test(trimmed)) {
      return trimmed.replace(/^Sisa waktu: /, 'Time left: ');
    }
    if (/^Putar semua di /.test(trimmed)) {
      return trimmed.replace(/^Putar semua di /, 'Play all in ');
    }
    if (/^Lihat artis: /.test(trimmed)) {
      return trimmed.replace(/^Lihat artis: /, 'View artist: ');
    }
    if (/^Tersimpan di perangkat \((.+)\) • Bisa diputar tanpa internet dan ditambahkan ke playlist\.$/.test(trimmed)) {
      return trimmed.replace(/^Tersimpan di perangkat \((.+)\) • Bisa diputar tanpa internet dan ditambahkan ke playlist\.$/, 'Stored on device ($1) • Available offline and can be added to playlists.');
    }
    if (/^Diputar offline dari penyimpanan perangkat \((.+)\)\.$/.test(trimmed)) {
      return trimmed.replace(/^Diputar offline dari penyimpanan perangkat \((.+)\)\.$/, 'Playing offline from device storage ($1).');
    }
    if (/^Audio (.+) • Streaming langsung dari (.+) tanpa iklan\.$/.test(trimmed)) {
      return trimmed.replace(/^Audio (.+) • Streaming langsung dari (.+) tanpa iklan\.$/, 'Audio $1 • Streaming directly from $2 ad-free.');
    }
    if (/^Tidak ada hasil ditemukan untuk "(.+)"\. Coba kata kunci lain atau ganti search engine\.$/.test(trimmed)) {
      return trimmed.replace(/^Tidak ada hasil ditemukan untuk "(.+)"\. Coba kata kunci lain atau ganti search engine\.$/, 'No results found for "$1". Try another keyword or switch search engine.');
    }
    if (/^Tidak ada lagu yang cocok dengan filter "(.+)"\.$/.test(trimmed)) {
      return trimmed.replace(/^Tidak ada lagu yang cocok dengan filter "(.+)"\.$/, 'No tracks match the filter "$1".');
    }
    if (/^Dibuat pada /.test(trimmed)) {
      return trimmed.replace(/^Dibuat pada /, 'Created on ');
    }
    if (/^Musik akan berhenti dalam (\d+) menit\. Mode tidur aktif\.$/.test(trimmed)) {
      return trimmed.replace(/^Musik akan berhenti dalam (\d+) menit\. Mode tidur aktif\.$/, 'Music will stop in $1 minutes. Sleep timer active.');
    }
    if (/^Mode Suara: (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Mode Suara: (.+)$/, 'Sound Mode: $1');
    }
    if (/^Efek Suara: (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Efek Suara: (.+)$/, 'Sound FX: $1');
    }
    if (/^Menyimpan (\d+) lagu ke mode offline\.\.\.$/.test(trimmed)) {
      return trimmed.replace(/^Menyimpan (\d+) lagu ke mode offline\.\.\.$/, 'Saving $1 tracks for offline mode...');
    }
    if (/^Selesai: (\d+) lagu siap diputar offline(.*)$/.test(trimmed)) {
      return trimmed.replace(/^Selesai: (\d+) lagu siap diputar offline(.*)$/, 'Done: $1 tracks ready offline$2');
    }
    if (/^(\d+) file audio lokal disimpan untuk putar offline!$/.test(trimmed)) {
      return trimmed.replace(/^(\d+) file audio lokal disimpan untuk putar offline!$/, '$1 local audio files saved for offline playback!');
    }
    if (/^(\d+) audio lokal \(FLAC\/MP3\/WAV\) disimpan ke Lagu Offline!$/.test(trimmed)) {
      return trimmed.replace(/^(\d+) audio lokal \(FLAC\/MP3\/WAV\) disimpan ke Lagu Offline!$/, '$1 local audio files (FLAC/MP3/WAV) saved to Offline Songs!');
    }
    if (/^Antrean \((\d+) lagu\) disimpan ke (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Antrean \((\d+) lagu\) disimpan ke (.+)$/, 'Queue ($1 tracks) saved to $2');
    }
    if (/^Berhasil mengimpor (\d+) lagu ke (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Berhasil mengimpor (\d+) lagu ke (.+)$/, 'Successfully imported $1 tracks to $2');
    }
    if (/^(.+) berhasil dibuat!$/.test(trimmed)) {
      return trimmed.replace(/^(.+) berhasil dibuat!$/, '$1 created!');
    }
    if (/^(\d+) file audio lokal ditambahkan ke "(.+)"\.$/.test(trimmed)) {
      return trimmed.replace(/^(\d+) file audio lokal ditambahkan ke "(.+)"\.$/, '$1 local audio files added to "$2".');
    }
    if (/^Backup berhasil dipulihkan(.*)$/.test(trimmed)) {
      return trimmed.replace(/^Backup berhasil dipulihkan(.*)$/, 'Backup restored$1');
    }
    if (/^Akan diputar berikutnya: (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Akan diputar berikutnya: (.+)$/, 'Up next: $1');
    }
    if (/^"(.+)" dihapus dari antrean\.$/.test(trimmed)) {
      return trimmed.replace(/^"(.+)" dihapus dari antrean\.$/, '"$1" removed from queue.');
    }
    if (/^Visualizer: (.+)$/.test(trimmed)) {
      const visMap = {
        'Mode Gelombang': 'Wave Mode',
        'Mode Spektrum Bar': 'Spectrum Bar Mode',
        'Mode Kuantum': 'Quantum Mode'
      };
      return trimmed.replace(/^Visualizer: (.+)$/, (_, v) => `Visualizer: ${visMap[v] || v}`);
    }
    if (/^Preset Equalizer: (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Preset Equalizer: (.+)$/, 'Equalizer Preset: $1');
    }
    if (/^Engine diubah ke: (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Engine diubah ke: (.+)$/, 'Engine switched to: $1');
    }
    if (/^Crossfade diatur ke (\d+) detik\.$/.test(trimmed)) {
      return trimmed.replace(/^Crossfade diatur ke (\d+) detik\.$/, 'Crossfade set to $1s.');
    }
    if (/^Menyimpan "(.+)" untuk putar offline\.\.\.$/.test(trimmed)) {
      return trimmed.replace(/^Menyimpan "(.+)" untuk putar offline\.\.\.$/, 'Saving "$1" for offline playback...');
    }
    if (/^"(.+)" siap diputar offline & masuk playlist!$/.test(trimmed)) {
      return trimmed.replace(/^"(.+)" siap diputar offline & masuk playlist!$/, '"$1" ready offline & added to playlist!');
    }
    if (/^Mengekspor file offline: (.+)$/.test(trimmed)) {
      return trimmed.replace(/^Mengekspor file offline: (.+)$/, 'Exporting offline file: $1');
    }
    if (/^Ditambahkan ke playlist "(.+)"$/.test(trimmed)) {
      return trimmed.replace(/^Ditambahkan ke playlist "(.+)"$/, 'Added to playlist "$1"');
    }
    if (/^Lagu sudah ada di "(.+)"$/.test(trimmed)) {
      return trimmed.replace(/^Lagu sudah ada di "(.+)"$/, 'Track is already in "$1"');
    }
    if (/^Nama playlist diubah menjadi "(.+)"\.$/.test(trimmed)) {
      return trimmed.replace(/^Nama playlist diubah menjadi "(.+)"\.$/, 'Playlist renamed to "$1".');
    }
    if (/^Wallpaper (Live Video|Gambar) diterapkan!$/.test(trimmed)) {
      return trimmed.replace(/^Wallpaper (Live Video|Gambar) diterapkan!$/, (_, t) => `${t === 'Live Video' ? 'Live Video' : 'Image'} wallpaper applied!`);
    }
    return trimmed;
  }

  function translateText(str) {
    if (typeof str !== 'string') return str;
    if (getLang() !== 'en') return str;
    return translateDynamicEn(str.trim());
  }

  let isApplying = false;

  function walkAndTranslateTextNodes(root, code) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') continue;
      if (parent.hasAttribute('data-i18n')) continue;

      if (node._miraveOrig === undefined || (node._miraveLastSet !== undefined && node.nodeValue !== node._miraveLastSet)) {
        node._miraveOrig = node.nodeValue;
      }
      const orig = node._miraveOrig;
      const trimmed = orig.trim();
      if (!trimmed) continue;

      if (code === 'en') {
        const translated = translateDynamicEn(trimmed);
        if (translated !== trimmed) {
          const nextVal = orig.replace(trimmed, translated);
          if (node.nodeValue !== nextVal) {
            node.nodeValue = nextVal;
          }
          node._miraveLastSet = nextVal;
        } else {
          node._miraveLastSet = node.nodeValue;
        }
      } else {
        if (node.nodeValue !== orig) {
          node.nodeValue = orig;
        }
        node._miraveLastSet = orig;
      }
    }
  }

  function applyLanguage(lang = getLang()) {
    if (isApplying) return;
    isApplying = true;
    try {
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

      walkAndTranslateTextNodes(document.getElementById('app') || document.body, code);
      applyGreeting(code);

      const langBtn = document.getElementById('btn-lang-toggle');
      if (langBtn) {
        langBtn.textContent = code.toUpperCase();
        langBtn.title = code === 'id' ? 'Ganti Bahasa (ID / EN)' : 'Switch Language (EN / ID)';
      }
    } finally {
      isApplying = false;
    }
  }

  // Automatically translate dynamically added/updated DOM nodes when in English
  let observerTimer = null;
  function startObserver() {
    const target = document.getElementById('app') || document.body;
    if (!target || window.__miraveI18nObserver) return;
    const obs = new MutationObserver(() => {
      if (isApplying || getLang() !== 'en') return;
      clearTimeout(observerTimer);
      observerTimer = setTimeout(() => {
        if (getLang() === 'en') applyLanguage('en');
      }, 24);
    });
    obs.observe(target, { childList: true, subtree: true, characterData: true });
    window.__miraveI18nObserver = obs;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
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

  window.i18n = { t, tr, translateText, getLang, setLang, applyLanguage };
})();
