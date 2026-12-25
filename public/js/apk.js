/* Khusus APK: layar lirik penuh bergaya Apple Music.
   Hanya memanggil fungsi pemutar yang sudah ada; tidak mengubah cara lagu diputar. */
(() => {
  if (!document.documentElement.classList.contains('is-apk')) return;
  const layout = document.querySelector('.spotify-layout');
  const drawer = document.getElementById('right-drawer');
  const container = document.getElementById('lyrics-container');
  const lyricsTab = document.querySelector('.drawer-tab[data-drawer="lyrics"]');
  const player = window.player;
  const lyrics = window.lyricsManager;
  if (!layout || !drawer || !container || !lyricsTab || !player || !lyrics) return;

  // Tanpa listener ini WebView Android tidak menampilkan efek tekan (:active)
  document.addEventListener('touchstart', () => {}, { passive: true });

  const icon = (d, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true"><path d="${d}"/></svg>`;
  const PLAY = icon('M7 4.5v15l13-7.5z');
  const PAUSE = icon('M6 4.5h4.500v15H6zM13.500 4.5H18v15h-4.5z');
  const home = { parent: container.parentNode, next: container.nextSibling };

  const view = document.createElement('div');
  view.id = 'apk-lyrics';
  view.innerHTML = `
    <div class="al-bg"></div>
    <button type="button" class="al-handle" data-act="close" aria-label="Tutup lirik"><i></i></button>
    <div class="al-head">
      <img alt=""><div><b></b><span></span></div>
      <button type="button" class="al-round" data-act="like" aria-label="Sukai">${icon('M12 3.5l2.600 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8L3.500 9.7l5.900-.9z')}</button>
      <button type="button" class="al-round" data-act="more" aria-label="Lainnya">${icon('M6 10.3a1.700 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zm6 0a1.700 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zm6 0a1.700 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z')}</button>
    </div>
    <div class="al-stage"></div>
    <div class="al-foot">
      <div class="al-float">
        <button type="button" class="al-round al-tool" data-act="shuffle" aria-label="Acak">${icon('M17 3l4 4-4 4V8h-2l-7 9H3v-2h4l7-9h3zM3 7h5l2 2.5-1.3 1.6L7 9H3zm12 8h2v-2l4 4-4 4v-3h-3l-2-2.5 1.3-1.6z')}</button>
        <button type="button" class="al-round al-tool" data-act="repeat" aria-label="Ulangi">${icon('M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z')}</button>
      </div>
      <input class="al-seek" type="range" min="0" max="1000" value="0" aria-label="Posisi lagu">
      <div class="al-times"><span>0:00</span><em></em><span>-0:00</span></div>
      <div class="al-ctrl">
        <button type="button" class="al-btn" data-act="prev" aria-label="Sebelumnya">${icon('M12 6v12l-9-6zM22 6v12l-9-6z')}</button>
        <button type="button" class="al-btn al-play" data-act="play" aria-label="Putar atau jeda">${PLAY}</button>
        <button type="button" class="al-btn" data-act="next" aria-label="Berikutnya">${icon('M2 6l9 6-9 6zM12 6l9 6-9 6z')}</button>
      </div>
      <div class="al-vol">
        ${icon('M4 9v6h4l5 5V4L8 9z')}
        <input type="range" min="0" max="1" step="0.01" aria-label="Volume">
        ${icon('M3 9v6h4l5 5V4L7 9zm13.500 3A4.500 4.5 0 0 0 14 8v8a4.500 4.5 0 0 0 2.5-4zM14 3.2v2.100a7 7 0 0 1 0 13.4v2.100a9 9 0 0 0 0-17.6z')}
      </div>
      <div class="al-row">
        <button type="button" class="al-tool on" data-act="close" aria-label="Tutup lirik">${icon('M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 5v3h2c0 1-.7 1.6-2 1.8V15c2.5-.3 3.7-1.7 3.7-4V9zm6.3 0v3h2c0 1-.7 1.6-2 1.8V15c2.500-.3 3.700-1.7 3.700-4V9z')}</button>
        <button type="button" class="al-tool" data-act="sound" aria-label="Equalizer">${icon('M5 10h3v10H5zm5.500-6h3v16h-3zM16 13h3v7h-3z')}</button>
        <button type="button" class="al-tool" data-act="queue" aria-label="Antrean">${icon('M3 5h2v2H3zm5 0h13v2H8zM3 11h2v2H3zm5 0h13v2H8zM3 17h2v2H3zm5 0h13v2H8z')}</button>
      </div>
    </div>`;
  document.body.appendChild(view);

  const $ = (sel) => view.querySelector(sel);
  const stage = $('.al-stage');
  const seek = $('.al-seek');
  const volume = $('.al-vol input');
  const [now, quality, left] = view.querySelectorAll('.al-times > *');
  const playBtn = $('.al-play');
  // Sukai, acak, dan ulangi meneruskan ke tombol asli supaya perilakunya sama
  const original = { like: 'player-like-btn', shuffle: 'zoom-shuffle', repeat: 'zoom-repeat' };
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let shownCover = '';
  let shownPlaying = null;
  let dragging = false;
  let open = false;
  let restoreTimer = null;
  let idleTimer = null;

  function refresh() {
    if (!open) return;
    const song = player.currentSong;
    const key = song ? `${song.id}|${song.thumbnail}` : '';
    if (song && key !== shownCover) {
      shownCover = key;
      $('.al-head img').src = song.thumbnail || 'icons/icon-512.png';
      $('.al-head b').textContent = song.title || '';
      $('.al-head span').textContent = song.artist || '';
    }
    if (player.isPlaying !== shownPlaying) {
      shownPlaying = player.isPlaying;
      playBtn.innerHTML = shownPlaying ? PAUSE : PLAY;
    }
    for (const [act, id] of Object.entries(original)) {
      const src = document.getElementById(id);
      $(`[data-act="${act}"]`).classList.toggle('on', Boolean(src?.classList.contains('active') || src?.classList.contains('liked')));
    }
    const dur = player.getEffectiveDuration() || 0;
    const cur = player.getEffectiveCurrentTime() || 0;
    quality.textContent = player._playingOffline ? 'OFFLINE' : 'ONLINE';
    left.textContent = `-${fmt(Math.max(0, dur - cur))}`;
    if (!dragging) {
      now.textContent = fmt(cur);
      seek.value = dur ? Math.round((cur / dur) * 1000) : 0;
      seek.style.setProperty('--p', `${seek.value / 10}%`);
      volume.value = player.volume;
      volume.style.setProperty('--p', `${player.volume * 100}%`);
    }
  }

  // Tombol menghilang setelah beberapa detik supaya lirik memenuhi layar (sentuh untuk memunculkan)
  function wake() {
    view.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (open && player.isPlaying && !dragging) view.classList.add('idle');
    }, 5000);
  }

  function setOpen(next) {
    if (next === open) return;
    open = next;
    clearTimeout(restoreTimer);
    if (next) {
      stage.appendChild(container);
      lyrics.anchorRatio = 0.04;
      shownPlaying = null;
      view.classList.add('show');
      refresh();
      wake();
      setTimeout(() => lyrics.recenter(), 120);
    } else {
      view.classList.remove('show');
      restoreTimer = setTimeout(() => {
        lyrics.anchorRatio = null;
        home.parent.insertBefore(container, home.next);
      }, 380);
    }
  }

  const sync = () => {
    const visible = layout.classList.contains('drawer-open') || drawer.classList.contains('apple-zoom');
    setOpen(visible && lyricsTab.classList.contains('active'));
  };

  const closeView = () => {
    if (drawer.classList.contains('apple-zoom')) document.getElementById('btn-apple-zoom-close')?.click();
    document.getElementById('btn-close-drawer')?.click();
  };

  view.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'close') closeView();
    else if (act === 'prev') player.playPrev();
    else if (act === 'next') player.playNext();
    else if (act === 'play') player.togglePlayPause();
    else if (act === 'queue') {
      if (drawer.classList.contains('apple-zoom')) document.getElementById('btn-apple-zoom-close')?.click();
      window.openAppDrawer?.('queue');
    } else if (act === 'sound') {
      closeView();
      document.getElementById('btn-equalizer-modal')?.click();
    } else if (act === 'more') {
      closeView();
      document.getElementById('zoom-more-btn')?.click();
    } else if (original[act]) document.getElementById(original[act])?.click();
    setTimeout(refresh, 150);
  });

  // Saat tombol tersembunyi, sentuhan pertama hanya memunculkannya (tidak melompati lagu)
  view.addEventListener('click', (e) => {
    const hidden = view.classList.contains('idle');
    wake();
    if (hidden && e.target.closest('.al-stage')) e.stopPropagation();
  }, true);

  // Geser layar: buramnya hilang supaya lirik lain bisa dibaca
  let browseTimer = null;
  stage.addEventListener('touchmove', () => {
    view.classList.add('browsing');
    clearTimeout(browseTimer);
    browseTimer = setTimeout(() => view.classList.remove('browsing'), 2400);
  }, { passive: true });

  // Geser ke bawah di bagian judul untuk menutup
  let startY = null;
  $('.al-head').addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  $('.al-head').addEventListener('touchend', (e) => {
    if (startY !== null && e.changedTouches[0].clientY - startY > 70) closeView();
    startY = null;
  }, { passive: true });

  seek.addEventListener('input', () => {
    dragging = true;
    seek.style.setProperty('--p', `${seek.value / 10}%`);
    now.textContent = fmt((seek.value / 1000) * (player.getEffectiveDuration() || 0));
    wake();
  });
  seek.addEventListener('change', () => {
    dragging = false;
    player.seek((seek.value / 1000) * (player.getEffectiveDuration() || 0));
  });
  volume.addEventListener('input', () => {
    player.setVolume(parseFloat(volume.value));
    volume.style.setProperty('--p', `${volume.value * 100}%`);
    wake();
  });

  const watch = new MutationObserver(sync);
  [layout, drawer, lyricsTab].forEach((el) => watch.observe(el, { attributes: true, attributeFilter: ['class'] }));
  setInterval(refresh, 500);
  sync();
})();
