/**
 * AURA - Synced & Plain Lyrics Controller
 * Real-time karaoke-style auto-scroll, vocal lead compensation, and click-to-seek
 */

class LyricsManager {
  constructor() {
    this.lyricsContainer = document.getElementById('lyrics-container');
    this.titleEl = document.getElementById('lyrics-track-title');
    this.artistEl = document.getElementById('lyrics-track-artist');

    this.currentLyrics = []; // [{ time: seconds|null, text: string, el: HTMLElement }]
    this.activeIndex = -1;
    this.isPlainMode = false;
    this.isLoading = false;
    this.currentSongId = null;

    // User manual scroll detection
    this.userInteracting = false;
    this.userScrollTimer = null;
    this._scrollRaf = null;

    // Neutral 0ms base offset; dynamically compensates WebAudio outputLatency so highlight matches audible vocals
    this.syncLeadOffset = 0;
    this.userOffset = 0;
    this.tempoScale = 1;
    this.savedOffsets = this.loadSavedOffsets();

    this.initScrollListeners();
    this.initSyncControls();
  }

  loadSavedOffsets() {
    try {
      return JSON.parse(localStorage.getItem('mirave_lyric_offsets') || '{}');
    } catch {
      return {};
    }
  }

  saveSongOffset(songId, offset) {
    if (!songId) return;
    if (Math.abs(offset) < 0.01) {
      delete this.savedOffsets[songId];
    } else {
      this.savedOffsets[songId] = Number(offset.toFixed(2));
    }
    try {
      localStorage.setItem('mirave_lyric_offsets', JSON.stringify(this.savedOffsets));
    } catch {}
  }

  initSyncControls() {
    const minusBtn = document.getElementById('btn-lyric-sync-minus');
    const resetBtn = document.getElementById('btn-lyric-sync-reset');
    const plusBtn = document.getElementById('btn-lyric-sync-plus');

    if (minusBtn) minusBtn.addEventListener('click', () => this.nudgeOffset(-0.5));
    if (resetBtn) resetBtn.addEventListener('click', () => this.resetOffset());
    if (plusBtn) plusBtn.addEventListener('click', () => this.nudgeOffset(0.5));
    this.updateSyncBadge();
  }

  nudgeOffset(delta) {
    this.userOffset = Number(Math.max(-15, Math.min(15, this.userOffset + delta)).toFixed(2));
    this.saveSongOffset(this.currentSongId, this.userOffset);
    this.updateSyncBadge();
    if (window.player) {
      const cur = window.player.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : (window.player.audio?.currentTime || 0);
      this.updateTime(cur);
    }
  }

  resetOffset() {
    this.userOffset = 0;
    this.saveSongOffset(this.currentSongId, 0);
    this.updateSyncBadge();
    if (window.player) {
      const cur = window.player.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : (window.player.audio?.currentTime || 0);
      this.updateTime(cur);
    }
  }

  updateSyncBadge() {
    const el = document.getElementById('btn-lyric-sync-reset');
    if (!el) return;
    const v = this.userOffset || 0;
    el.textContent = v === 0 ? '0.0s' : `${v > 0 ? '+' : ''}${v.toFixed(1)}s`;
    el.classList.toggle('modified', Math.abs(v) >= 0.05);
  }

  initScrollListeners() {
    if (!this.lyricsContainer) return;

    const onUserScroll = () => {
      this.userInteracting = true;
      if (this._scrollRaf) {
        cancelAnimationFrame(this._scrollRaf);
        this._scrollRaf = null;
      }
      if (this.userScrollTimer) clearTimeout(this.userScrollTimer);
      // Resume auto-scroll after 2.4 seconds of no user touch/wheel
      this.userScrollTimer = setTimeout(() => {
        this.userInteracting = false;
        this.recenter();
      }, 2400);
    };

    this.lyricsContainer.addEventListener('wheel', onUserScroll, { passive: true });
    this.lyricsContainer.addEventListener('touchmove', onUserScroll, { passive: true });
    if (this.lyricsContainer.parentElement) {
      this.lyricsContainer.parentElement.addEventListener('wheel', onUserScroll, { passive: true });
      this.lyricsContainer.parentElement.addEventListener('touchmove', onUserScroll, { passive: true });
    }
  }

  recenter() {
    if (this.activeIndex >= 0 && this.currentLyrics[this.activeIndex]?.el) {
      this.scrollToActiveLine(this.currentLyrics[this.activeIndex].el);
    }
  }

  async loadLyrics(song) {
    if (!song || !song.id) {
      this.clear();
      return;
    }

    if (this.currentSongId === song.id && this.currentLyrics.length > 0) {
      return; // already loaded
    }

    this.currentSongId = song.id;
    this.activeIndex = -1;
    this.currentLyrics = [];
    this.tempoScale = 1;
    this.userOffset = this.savedOffsets[song.id] || 0;
    this.updateSyncBadge();

    if (this.titleEl) this.titleEl.textContent = song.title || 'Lagu';
    if (this.artistEl) this.artistEl.textContent = song.artist || 'Artis';

    if (this.lyricsContainer) {
      const msg = window.i18n?.tr ? window.i18n.tr('Mencari lirik lagu...', 'Searching for lyrics...') : 'Mencari lirik lagu...';
      this.lyricsContainer.innerHTML = `<p class="lyrics-placeholder">${msg}</p>`;
    }

    try {
      let knownDuration = song.durationSec ? Math.round(song.durationSec) : 0;
      const audioEl = window.player?.audio;
      const playerDur = window.player?.getEffectiveDuration ? window.player.getEffectiveDuration() : 0;
      if (!knownDuration && playerDur > 0) {
        knownDuration = Math.round(playerDur);
      }
      if (!knownDuration && audioEl) {
        if (audioEl.duration && isFinite(audioEl.duration) && audioEl.duration > 0) {
          knownDuration = Math.round(audioEl.duration);
        } else {
          // Wait briefly for audio metadata so we pass exact track duration to LRCLIB
          await new Promise((resolve) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              audioEl.removeEventListener('loadedmetadata', finish);
              resolve();
            };
            audioEl.addEventListener('loadedmetadata', finish, { once: true });
            setTimeout(finish, 1800);
          });
          if (this.currentSongId !== song.id) return;
          if (audioEl.duration && isFinite(audioEl.duration) && audioEl.duration > 0) {
            knownDuration = Math.round(audioEl.duration);
          }
        }
      }

      const params = new URLSearchParams({
        track: song.title,
        artist: song.artist,
        duration: knownDuration || ''
      });

      const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
      let data = {};
      try {
        const res = await fetch(`${apiBase}/api/lyrics?${params.toString()}`, { signal: AbortSignal.timeout(10000) });
        if (res.ok) data = await res.json();
      } catch (err) {
        console.warn('Lyrics API failed, trying LRCLIB directly:', err);
      }

      // Guard against stale async responses if the user skipped to another song
      if (this.currentSongId !== song.id) return;

      // If audio metadata arrived later and actual duration differs (> 4s) from what we fetched, re-query once
      if (audioEl?.duration && isFinite(audioEl.duration) && audioEl.duration > 0) {
        const realDur = Math.round(audioEl.duration);
        if (!data.lrcDuration || Math.abs(data.lrcDuration - realDur) > 4) {
          const retryParams = new URLSearchParams({
            track: song.title,
            artist: song.artist,
            duration: realDur
          });
          const retryData = await fetch(`${apiBase}/api/lyrics?${retryParams.toString()}`, { signal: AbortSignal.timeout(10000) })
            .then((r) => r.json()).catch(() => ({}));
          if (this.currentSongId !== song.id) return;
          if (retryData.syncedLyrics || retryData.plainLyrics) {
            Object.assign(data, retryData);
          }
        }
      }

      // Client-side direct LRCLIB fallback ONLY with strict title/artist/duration validation
      if (!data.syncedLyrics && !data.plainLyrics) {
        try {
          const cleanTitle = (song.title || '')
            .replace(/\[[^\]]*\]|\([^\)]*\)/g, ' ')
            .replace(/\b(official(\s*music)?\s*video|official\s*audio|lyrics?|visualizer|mv|hd|4k)\b/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          const cleanArtist = (song.artist || '')
            .replace(/\s*-\s*topic\b/gi, '')
            .replace(/\b(vevo|official)\b/gi, '')
            .trim();
          const cleanQ = `${cleanTitle} ${cleanArtist}`.trim();
          if (cleanTitle && cleanQ) {
            const lrcRes = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(cleanQ)}`, { signal: AbortSignal.timeout(6000) });
            if (lrcRes.ok) {
              const items = await lrcRes.json();
              if (this.currentSongId !== song.id) return;
              const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
              const tTarget = norm(cleanTitle);
              const aTarget = norm(cleanArtist);
              const tWords = new Set(tTarget.split(' ').filter(Boolean));
              let best = null;
              let bestScore = -Infinity;
              for (const it of (Array.isArray(items) ? items : [])) {
                if (!it?.syncedLyrics?.trim() && !it?.plainLyrics?.trim()) continue;
                const nt = norm(it.trackName || it.name || '');
                const na = norm(it.artistName || '');
                const candWords = new Set(nt.split(' ').filter(Boolean));
                let overlap = 0;
                for (const w of tWords) if (candWords.has(w)) overlap++;
                const ratio = tWords.size ? overlap / Math.max(tWords.size, candWords.size || 1) : 0;
                const titleOk = nt === tTarget || (tTarget.length >= 3 && (nt.includes(tTarget) || tTarget.includes(nt))) || ratio >= 0.6;
                if (!titleOk) continue;
                let sc = (nt === tTarget ? 60 : Math.round(ratio * 45));
                if (aTarget) {
                  if (na === aTarget || na.includes(aTarget) || aTarget.includes(na)) sc += 45;
                  else sc -= 35;
                }
                if (knownDuration > 0 && it.duration > 0) {
                  const diff = Math.abs(it.duration - knownDuration);
                  if (diff <= 4) sc += 50;
                  else if (diff <= 15) sc += 15;
                  else if (diff > 25) continue;
                }
                if (it.syncedLyrics?.trim()) sc += 30;
                if (sc > bestScore) { bestScore = sc; best = it; }
              }
              if (best && bestScore >= 45) {
                data.syncedLyrics = best.syncedLyrics || null;
                data.plainLyrics = best.plainLyrics || null;
                data.lrcDuration = best.duration || null;
              }
            }
          }
        } catch {}
      }

      // Re-check once audio duration metadata arrives if LRC duration differs by > 4s
      if (audioEl && (!audioEl.duration || !isFinite(audioEl.duration))) {
        const songIdAtFetch = song.id;
        const lrcDurAtFetch = data.lrcDuration || 0;
        const onMetaLate = async () => {
          if (this.currentSongId !== songIdAtFetch) return;
          if (!audioEl.duration || !isFinite(audioEl.duration) || audioEl.duration <= 0) return;
          const realDur = Math.round(audioEl.duration);
          if (!lrcDurAtFetch || Math.abs(lrcDurAtFetch - realDur) > 4) {
            try {
              const retryParams = new URLSearchParams({
                track: song.title,
                artist: song.artist,
                duration: realDur
              });
              const retryRes = await fetch(`${apiBase}/api/lyrics?${retryParams.toString()}`);
              const retryData = await retryRes.json();
              if (this.currentSongId !== songIdAtFetch) return;
              if (retryData.syncedLyrics) {
                this._lastLrcDuration = retryData.lrcDuration || 0;
                this._lastSongTitle = song.title || '';
                this.renderSyncedLyrics(retryData.syncedLyrics);
                this.updateTempoScale(this._lastLrcDuration, realDur, song.title);
                const cur = window.player?.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : (audioEl.currentTime || 0);
                this.updateTime(cur);
              } else if (retryData.plainLyrics && !data.syncedLyrics) {
                this.renderPlainLyrics(retryData.plainLyrics);
              }
            } catch {}
          }
        };
        audioEl.addEventListener('loadedmetadata', onMetaLate, { once: true });
      }

      if (data.syncedLyrics) {
        this._lastLrcDuration = data.lrcDuration || 0;
        this._lastSongTitle = song.title || '';
        this.renderSyncedLyrics(data.syncedLyrics);
        const effDur = (window.player?.getEffectiveDuration ? window.player.getEffectiveDuration() : 0) || audioEl?.duration || knownDuration;
        this.updateTempoScale(this._lastLrcDuration, effDur, song.title);
        if (audioEl) {
          const songIdAtSync = song.id;
          const onDurReady = () => {
            if (this.currentSongId !== songIdAtSync) return;
            const curDur = (window.player?.getEffectiveDuration ? window.player.getEffectiveDuration() : 0) || audioEl.duration;
            if (curDur && isFinite(curDur) && curDur > 0) {
              this.updateTempoScale(this._lastLrcDuration, curDur, song.title);
              this.updateTime(window.player?.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : (audioEl.currentTime || 0));
            }
          };
          audioEl.addEventListener('loadedmetadata', onDurReady, { once: true });
          audioEl.addEventListener('durationchange', onDurReady, { once: true });
        }
      } else if (data.plainLyrics) {
        this.renderPlainLyrics(data.plainLyrics);
      } else {
        if (this.lyricsContainer) {
          this.renderNoLyrics('Lirik tidak ditemukan untuk lagu ini.', 'Lyrics not found for this song.');
        }
      }
    } catch (err) {
      if (this.currentSongId !== song.id) return;
      console.warn('Lyrics fetch failed:', err);
      if (this.lyricsContainer) {
        this.renderNoLyrics('Gagal memuat lirik.', 'Failed to load lyrics.');
      }
    }
  }

  renderNoLyrics(id, en) {
    const msg = window.i18n?.tr ? window.i18n.tr(id, en) : id;
    const badge = window.i18n?.tr ? window.i18n.tr('INSTRUMENTAL', 'INSTRUMENTAL') : 'INSTRUMENTAL';
    const title = window.i18n?.tr ? window.i18n.tr('Nikmati Alunan Musiknya', 'Let the Music Speak') : 'Nikmati Alunan Musiknya';
    const retryLabel = window.i18n?.tr ? window.i18n.tr('Coba Muat Ulang Lirik', 'Retry Lyrics') : 'Coba Muat Ulang Lirik';
    this.lyricsContainer.innerHTML = `
      <div class="lyrics-editorial-empty" role="status">
        <div class="lyrics-duo-stage" aria-hidden="true">
          <div class="lyrics-duo-glow"></div>
          <img src="icons/no-lyrics-duo.webp" alt="" class="lyrics-duo-gif" decoding="async">
        </div>
        <div class="lyrics-empty-copy">
          <span class="lyrics-editorial-badge"><i class="badge-pulse"></i>${badge}</span>
          <h4>${title}</h4>
          <p>${msg}</p>
          <button type="button" class="lyrics-retry-pill" id="btn-retry-lyrics">${retryLabel}</button>
        </div>
      </div>
    `;
    document.getElementById('btn-retry-lyrics')?.addEventListener('click', () => {
      const cur = window.player?.currentSong;
      if (cur) {
        this.currentSongId = null;
        this.loadLyrics(cur);
      }
    });
  }

  parseLRC(lrcText) {
    const lines = lrcText.split('\n');
    const result = [];
    const timeRegex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const offsetRegex = /\[offset:\s*([+-]?\d+)\]/i;
    let globalOffsetSec = 0;

    // Check for global [offset:xxx] (in ms)
    for (const line of lines) {
      const offsetMatch = line.match(offsetRegex);
      if (offsetMatch) {
        globalOffsetSec = (parseInt(offsetMatch[1], 10) || 0) / 1000;
        break;
      }
    }

    for (const line of lines) {
      // Skip metadata tags
      if (/^\[(ti|ar|al|by|offset|length|re|ve):/i.test(line.trim())) continue;

      const matches = [...line.matchAll(timeRegex)];
      const text = line.replace(timeRegex, '').trim();
      const isInstMarker = !text || /^([♪🎵🎶•.\-~_\s]+|\(?\[?(instrumental|intro|outro|interlude|music|solo|break)\]?\)?)$/i.test(text);

      if (matches.length > 0) {
        for (const m of matches) {
          const minutes = parseInt(m[1], 10);
          const seconds = parseInt(m[2], 10);
          let ms = 0;
          if (m[3]) {
            ms = parseInt(m[3], 10) * Math.pow(10, 3 - m[3].length);
          }
          const time = (minutes * 60) + seconds + (ms / 1000) - globalOffsetSec;
          result.push({ time: Math.max(0, time), text: isInstMarker ? '' : text, isInstrumental: isInstMarker });
        }
      }
    }

    result.sort((a, b) => a.time - b.time);

    // Filter out consecutive/redundant instrumental markers too close to a vocal line
    const cleaned = [];
    for (let i = 0; i < result.length; i++) {
      const cur = result[i];
      if (cur.isInstrumental) {
        const prev = cleaned[cleaned.length - 1];
        const next = result[i + 1];
        if (prev && prev.isInstrumental) continue;
        if (next && !next.isInstrumental && (next.time - cur.time) < 3.0) continue;
      }
      cleaned.push(cur);
    }

    // Add intro instrumental indicator if singing starts after >= 4.5s
    if (cleaned.length > 0 && !cleaned[0].isInstrumental && cleaned[0].time >= 4.5) {
      cleaned.unshift({ time: 0, text: '', isInstrumental: true });
    }

    // Add mid-song instrumental break indicator for long gaps (>= 12s)
    const withBreaks = [];
    for (let i = 0; i < cleaned.length; i++) {
      const cur = cleaned[i];
      withBreaks.push(cur);
      const next = cleaned[i + 1];
      if (next && !cur.isInstrumental && !next.isInstrumental && (next.time - cur.time) >= 12) {
        withBreaks.push({ time: Number((cur.time + 6).toFixed(2)), text: '', isInstrumental: true });
      }
    }

    return withBreaks;
  }

  renderSyncedLyrics(lrcText) {
    const parsed = this.parseLRC(lrcText);
    if (parsed.length === 0) {
      this.renderPlainLyrics(lrcText);
      return;
    }

    if (!this.lyricsContainer) return;
    this.lyricsContainer.innerHTML = '';
    this.lyricsContainer.scrollTop = 0;
    this.currentLyrics = [];
    this.activeIndex = -1;
    this.isPlainMode = false;
    this.lyricsContainer.classList.remove('is-plain');

    const fragment = document.createDocumentFragment();

    parsed.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = item.isInstrumental ? 'lyric-line lyric-instrumental' : 'lyric-line';
      if (item.isInstrumental) {
        div.innerHTML = `
          <span class="lyric-inst-wrap" aria-label="Instrumental">
            <svg class="lyric-inst-note" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z"/>
            </svg>
            <span class="lyric-inst-dots" aria-hidden="true"><span></span><span></span><span></span></span>
          </span>
        `;
      } else {
        div.textContent = item.text;
      }
      div.dataset.time = item.time;
      div.dataset.index = index;

      div.addEventListener('click', () => {
        if (window.player) {
          window.player.seek(Math.max(0, item.time - (this.userOffset || 0)));
        }
      });

      fragment.appendChild(div);
      this.currentLyrics.push({
        time: item.time,
        text: item.text,
        el: div
      });
    });

    this.lyricsContainer.appendChild(fragment);

    // Initial positioning if already playing
    if (window.player) {
      const cur = window.player.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : (window.player.audio?.currentTime || 0);
      this.updateTime(cur);
    }
  }

  renderPlainLyrics(plainText) {
    if (!this.lyricsContainer) return;
    this.lyricsContainer.innerHTML = '';
    this.lyricsContainer.scrollTop = 0;
    this.currentLyrics = [];
    this.activeIndex = -1;
    this.isPlainMode = true;
    this.lyricsContainer.classList.add('is-plain');

    const lines = plainText.split('\n');
    const fragment = document.createDocumentFragment();

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const div = document.createElement('div');
      div.className = 'lyric-line';
      div.textContent = trimmed;
      div.dataset.index = idx;
      fragment.appendChild(div);
      this.currentLyrics.push({
        time: null,
        text: trimmed,
        el: div
      });
    });

    this.lyricsContainer.appendChild(fragment);

    if (window.player) {
      const cur = window.player.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : (window.player.audio?.currentTime || 0);
      this.updateTime(cur);
    }
  }

  onPlaybackDurationReady(songId, durationSec) {
    if (!songId || this.currentSongId !== songId || !durationSec || !isFinite(durationSec)) return;
    if (this.currentLyrics?.length > 0 && !this.isPlainMode) {
      this.updateTempoScale(this._lastLrcDuration || 0, durationSec, this._lastSongTitle || '');
      const cur = window.player?.getEffectiveCurrentTime ? window.player.getEffectiveCurrentTime() : 0;
      this.updateTime(cur);
    }
  }

  updateTempoScale(lrcDuration, audioDuration, title = '') {
    const lrcDur = Number(lrcDuration) || 0;
    const realDur = Number(audioDuration) || 0;
    const isSpedUp = /\b(sped\s*up|speed\s*up|nightcore)\b/i.test(title);
    const isSlowed = /\b(slowed|slow\s*(&|and|\+|n)?\s*reverb|reverb\s*slowed)\b/i.test(title);

    if (lrcDur > 15 && realDur > 15 && isFinite(realDur)) {
      const ratio = realDur / lrcDur;
      // Only apply tempo scaling on explicit speed-edited tracks OR extreme (>=15%) speed differences
      // so normal tracks with slightly longer YouTube intros/outros stay at exact 1.0x!
      if ((isSpedUp || isSlowed) && ratio >= 0.60 && ratio <= 1.55 && Math.abs(ratio - 1) > 0.03) {
        this.tempoScale = ratio;
        return;
      }
      // Lagu biasa tidak diregangkan: intro/outro video musik yang panjang bukan beda tempo
    }
    // Fallback when LRCLIB duration is absent: estimate from last lyric timestamp or title keywords
    const lastLineTime = this.currentLyrics?.[this.currentLyrics.length - 1]?.time || 0;
    if ((isSpedUp || isSlowed) && lastLineTime > 20 && realDur > 15 && isFinite(realDur)) {
      const estRatio = realDur / (lastLineTime + 8);
      if (estRatio >= 0.60 && estRatio <= 1.55 && Math.abs(estRatio - 1) > 0.06) {
        this.tempoScale = estRatio;
        return;
      }
    }
    if (isSpedUp) {
      this.tempoScale = 0.82;
      return;
    }
    if (isSlowed) {
      this.tempoScale = 1.18;
      return;
    }
    this.tempoScale = 1;
  }

  updateTime(currentTime) {
    if (!this.currentLyrics || this.currentLyrics.length === 0) return;

    let newIndex = -1;

    if (this.isPlainMode) {
      const dur = window.player?.getEffectiveDuration
        ? window.player.getEffectiveDuration()
        : ((window.player?.audio?.duration && isFinite(window.player.audio.duration))
          ? window.player.audio.duration
          : (window.player?.currentSong?.durationSec || 0));
      if (dur > 5) {
        const usable = Math.max(5, dur * 0.90);
        const t = Math.max(0, currentTime + (this.userOffset || 0) - dur * 0.05);
        newIndex = Math.min(
          this.currentLyrics.length - 1,
          Math.max(0, Math.floor((t / usable) * this.currentLyrics.length))
        );
      }
    } else {
      // Compensate WebAudio output/buffer latency so lyrics match what the user actually hears
      const ctx = window.player && !window.player._useYtFallback ? window.player.audioCtx : null;
      const rawLatency = ctx ? (Number(ctx.outputLatency) || Number(ctx.baseLatency) || 0) : 0;
      const audioLatency = Math.max(0, Math.min(0.25, rawLatency));
      const audibleTime = Math.max(0, currentTime - audioLatency);
      // Scale audibleTime if audio is a slowed+reverb / sped-up version relative to LRC duration
      const scaledTime = audibleTime / (this.tempoScale || 1);
      // Apply base alignment + per-song user offset
      const targetTime = scaledTime + this.syncLeadOffset + (this.userOffset || 0);

      // Binary search for the latest line at or before targetTime
      let lo = 0;
      let hi = this.currentLyrics.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (targetTime >= this.currentLyrics[mid].time) {
          newIndex = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
    }

    if (newIndex !== this.activeIndex) {
      const prevIndex = this.activeIndex;
      this.activeIndex = newIndex;

      // Apply dramatic proximity depth classes (active, near, mid, far, past)
      this.currentLyrics.forEach((item, idx) => {
        const el = item.el;
        if (!el) return;
        el.classList.remove('active', 'near', 'mid', 'far', 'past');
        if (this.activeIndex < 0) return;

        const dist = Math.abs(idx - this.activeIndex);
        if (idx === this.activeIndex) {
          el.classList.add('active');
        } else {
          if (idx < this.activeIndex) el.classList.add('past');
          if (dist === 1) el.classList.add('near');
          else if (dist === 2) el.classList.add('mid');
          else el.classList.add('far');
        }
      });

      // Smooth centered auto-scroll (also recenter immediately on initial mid-song load or seek jumps > 2 lines)
      const isJump = (prevIndex < 0 && newIndex > 0) || (prevIndex >= 0 && Math.abs(newIndex - prevIndex) > 2);
      if (this.activeIndex >= 0 && this.currentLyrics[this.activeIndex]?.el) {
        const activeEl = this.currentLyrics[this.activeIndex].el;
        if ((!this.userInteracting || isJump) && this.lyricsContainer) {
          this.scrollToActiveLine(activeEl);
        }
      }
    }
  }

  scrollToActiveLine(activeEl) {
    if (!this.lyricsContainer || !activeEl) return;
    const container = this.lyricsContainer;
    const parent = container.parentElement;
    // Normal drawer scrolls on #drawer-lyrics-content (parent), Apple Zoom scrolls on #lyrics-container
    const scrollEl = (container.scrollHeight > container.clientHeight + 4) ? container : (parent || container);
    if (!scrollEl || scrollEl.clientHeight <= 0) return;

    const cRect = scrollEl.getBoundingClientRect();
    const eRect = activeEl.getBoundingClientRect();
    const maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    // anchorRatio: posisi baris aktif dari atas (null = di tengah)
    const anchor = this.anchorRatio != null
      ? scrollEl.clientHeight * this.anchorRatio
      : (scrollEl.clientHeight - eRect.height) / 2;
    const rawTarget = scrollEl.scrollTop + (eRect.top - cRect.top) - anchor;
    const targetTop = Math.max(0, Math.min(maxScroll, rawTarget));

    const startTop = scrollEl.scrollTop;
    const dist = targetTop - startTop;
    if (Math.abs(dist) < 1) return;

    if (this._scrollRaf) {
      cancelAnimationFrame(this._scrollRaf);
      this._scrollRaf = null;
    }

    const duration = 280;
    const startTime = performance.now();
    // Smooth easeOutQuart curve at native 60fps+ display refresh rate
    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      scrollEl.scrollTop = startTop + dist * easeOutQuart(progress);
      if (progress < 1) {
        this._scrollRaf = requestAnimationFrame(step);
      } else {
        this._scrollRaf = null;
      }
    };

    this._scrollRaf = requestAnimationFrame(step);
  }

  clear() {
    if (this._scrollRaf) {
      cancelAnimationFrame(this._scrollRaf);
      this._scrollRaf = null;
    }
    this.currentSongId = null;
    this.currentLyrics = [];
    this.activeIndex = -1;
    if (this.titleEl) this.titleEl.textContent = '-';
    if (this.artistEl) this.artistEl.textContent = '-';
    if (this.lyricsContainer) {
      const msg = window.i18n?.tr ? window.i18n.tr('Lirik akan muncul di sini saat lagu diputar...', 'Lyrics will appear here when a song plays...') : 'Lirik akan muncul di sini saat lagu diputar...';
      this.lyricsContainer.innerHTML = `<p class="lyrics-placeholder">${msg}</p>`;
    }
  }
}

window.lyricsManager = new LyricsManager();
