/* Khusus APK: judul, sampul, latar warna, dan kontrol di layar lirik fullscreen.
   Hanya memanggil fungsi pemutar yang sudah ada; tidak mengubah cara lagu diputar. */
(() => {
  if (!document.documentElement.classList.contains('is-apk')) return;
  const drawer = document.getElementById('right-drawer');
  const player = window.player;
  if (!drawer || !player) return;

  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const PLAY = icon('M8 5v14l11-7z');
  const PAUSE = icon('M6 5h4v14H6zM14 5h4v14h-4z');
  drawer.insertAdjacentHTML('beforeend', `
    <div class="apk-lyr-bg"><i></i></div>
    <div class="apk-lyr-head"><img alt=""><div><b></b><span></span></div><button type="button" class="apk-lyr-btn apk-lyr-like" data-act="like" aria-label="Sukai">${icon('M12 21S3 15 3 8.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.8C21 15 12 21 12 21z')}</button></div>
    <div class="apk-lyr-foot">
      <input type="range" min="0" max="1000" value="0" aria-label="Posisi lagu">
      <div class="apk-lyr-time"><span>0:00</span><span>0:00</span></div>
      <div class="apk-lyr-ctrl">
        <button type="button" class="apk-lyr-btn apk-lyr-mode" data-act="shuffle" aria-label="Acak">${icon('M17 3l4 4-4 4V8h-2l-7 9H3v-2h4l7-9h3zM3 7h5l2 2.5-1.3 1.6L7 9H3zm12 8h2v-2l4 4-4 4v-3h-3l-2-2.5 1.3-1.6z')}</button>
        <button type="button" class="apk-lyr-btn" data-act="prev" aria-label="Sebelumnya">${icon('M6 6h2v12H6zm3.5 6l8.5 6V6z')}</button>
        <button type="button" class="apk-lyr-btn apk-lyr-play" data-act="play" aria-label="Putar atau jeda">${PLAY}</button>
        <button type="button" class="apk-lyr-btn" data-act="next" aria-label="Berikutnya">${icon('M6 18l8.5-6L6 6zM16 6v12h2V6z')}</button>
        <button type="button" class="apk-lyr-btn apk-lyr-mode" data-act="repeat" aria-label="Ulangi">${icon('M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z')}</button>
      </div>
    </div>`);

  const $ = (sel) => drawer.querySelector(sel);
  const range = $('.apk-lyr-foot input');
  const [now, total] = drawer.querySelectorAll('.apk-lyr-time span');
  const playBtn = $('[data-act="play"]');
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let shownSong = null;
  let shownPlaying = null;
  let dragging = false;

  const isOpen = () => drawer.classList.contains('apk-lyrics') && drawer.classList.contains('apple-zoom');

  function refresh() {
    if (!isOpen()) return;
    const song = player.currentSong;
    if (song && song.id !== shownSong) {
      shownSong = song.id;
      const cover = song.thumbnail || 'icons/icon-512.png';
      $('.apk-lyr-head img').src = cover;
      $('.apk-lyr-head b').textContent = song.title || '';
      $('.apk-lyr-head span').textContent = song.artist || '';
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
    total.textContent = fmt(dur);
    if (!dragging) {
      now.textContent = fmt(cur);
      range.value = dur ? Math.round((cur / dur) * 1000) : 0;
    }
  }

  range.addEventListener('input', () => {
    dragging = true;
    now.textContent = fmt((range.value / 1000) * (player.getEffectiveDuration() || 0));
  });
  range.addEventListener('change', () => {
    dragging = false;
    player.seek((range.value / 1000) * (player.getEffectiveDuration() || 0));
  });
  // Sukai, acak, dan ulangi meneruskan ke tombol asli supaya perilakunya sama
  const original = { like: 'player-like-btn', shuffle: 'zoom-shuffle', repeat: 'zoom-repeat' };
  const onTap = (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'prev') player.playPrev();
    else if (act === 'next') player.playNext();
    else if (act === 'play') player.togglePlayPause();
    else if (original[act]) document.getElementById(original[act])?.click();
    setTimeout(refresh, 150);
  };
  drawer.querySelector('.apk-lyr-ctrl').addEventListener('click', onTap);
  drawer.querySelector('.apk-lyr-head').addEventListener('click', onTap);

  // Aktif hanya kalau tab Lirik yang sedang terbuka
  const lyricsTab = document.querySelector('.drawer-tab[data-drawer="lyrics"]');
  const sync = () => {
    const on = Boolean(lyricsTab?.classList.contains('active'));
    if (drawer.classList.contains('apk-lyrics') !== on) drawer.classList.toggle('apk-lyrics', on);
    refresh();
  };
  const watch = new MutationObserver(sync);
  watch.observe(drawer, { attributes: true, attributeFilter: ['class'] });
  if (lyricsTab) watch.observe(lyricsTab, { attributes: true, attributeFilter: ['class'] });
  setInterval(refresh, 500);
  sync();
})();
