/**
 * AURA - Audio Playback Engine & Controller
 * Integrates HTML5 Audio, Web Audio API (EQ & Visualizer), MediaSession API, and Queue
 */

class AudioPlayer {
  constructor() {
    this.audio = document.getElementById('audio-engine');
    this.currentSong = null;
    this.queue = [];
    this.originalQueue = [];
    this.historyStack = [];
    this.queueIndex = -1;
    this.isRadioMode = false;
    this._radioFetching = false;

    // Dynamic album color state for all engines
    this.albumColors = {
      c1: [255, 255, 255],
      c2: [200, 200, 215],
      accent: [255, 255, 255]
    };

    // Playback state
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.8;
    this.repeatMode = 'off'; // 'off', 'all', 'one'
    this.isShuffle = false;
    this.crossfadeSeconds = 0;
    this._crossfadeTriggered = false;
    this._fadeRaf = null;
    this._useYtFallback = false;
    this._ytPlayer = null;
    this._ytPollTimer = null;
    this._ytApiPromise = null;

    // Web Audio API context & nodes (lazily created)
    this.audioCtx = null;
    this.audioSource = null;
    this.analyser = null;
    this.lowFilter = null;
    this.midFilter = null;
    this.highFilter = null;
    this.fxBassFilter = null;
    this.fxTrebleFilter = null;
    this.fxLowpassFilter = null;
    this.fxConvolver = null;
    this.fxDryGain = null;
    this.fxWetGain = null;
    this.fxPanner = null;
    this.fxPannerLfo = null;
    this.fxPannerDepth = null;
    this.fxPitchDry = null;
    this.fxPitchWet = null;
    this.fxPitchLfo1 = null;
    this.fxPitchLfo2 = null;
    this.fxPitchMod1 = null;
    this.fxPitchMod2 = null;
    this.visualizerActive = false;
    this.visAnimFrame = null;

    // Audio FX State (Speed, Pitch, Reverb, etc.)
    this.fxState = {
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
      ambientBg: true
    };
    this._lastAmbientThumb = null;

    // Ambient Player Visualizer & High-precision Lyrics Sync
    this.ambientCanvas = null;
    this.ambientCtx = null;
    this.ambientAnimFrame = null;
    this.ambientDataArray = null;
    this.playerMiniVis = null;
    this.lyricsTicker = null;
    this.scVisMode = 'wave'; // 'wave', 'bars', 'quantum'

    // Sleep Timer
    this.sleepTimerId = null;
    this.sleepIntervalId = null;
    this.sleepRemainingMs = 0;
    this.sleepEndTime = 0;
    this.stopAfterCurrentTrack = false;
    this._isScrubbing = false;

    // DOM Elements cache
    this.cacheDOMElements();
    this.bindAudioEvents();
    this.setupMediaSession();
    this.restoreSettings();
    this.initSoundCardInteractions();
  }

  cacheDOMElements() {
    // Desktop Player Elements
    this.dtThumb = document.getElementById('player-thumb');
    this.dtTitle = document.getElementById('player-title');
    this.dtArtist = document.getElementById('player-artist');
    this.dtPlayPauseBtn = document.getElementById('btn-play-pause');
    this.dtPlayIcon = this.dtPlayPauseBtn?.querySelector('.icon-play');
    this.dtPauseIcon = this.dtPlayPauseBtn?.querySelector('.icon-pause');
    this.dtTimeCurrent = document.getElementById('time-current');
    this.dtTimeDuration = document.getElementById('time-duration');
    this.dtProgressFill = document.getElementById('progress-bar-fill');
    this.dtProgressHandle = document.getElementById('progress-handle');
    this.dtProgressContainer = document.getElementById('progress-bar-container');
    this.dtLikeBtn = document.getElementById('player-like-btn');
    this.dtRepeatBtn = document.getElementById('btn-repeat');
    this.dtRepeatOneBadge = this.dtRepeatBtn?.querySelector('.repeat-one-indicator');
    this.dtShuffleBtn = document.getElementById('btn-shuffle');
    this.dtVolFill = document.getElementById('volume-bar-fill');
    this.dtMuteBtn = document.getElementById('btn-mute');
    this.dtVolIconHigh = this.dtMuteBtn?.querySelector('.vol-icon-high');
    this.dtVolIconMuted = this.dtMuteBtn?.querySelector('.vol-icon-muted');

    // Mobile Mini Player Elements
    this.mbMiniPlayer = document.getElementById('mobile-mini-player');
    this.mbMiniThumb = document.getElementById('mini-thumb');
    this.mbMiniTitle = document.getElementById('mini-title');
    this.mbMiniArtist = document.getElementById('mini-artist');
    this.mbMiniPlayPauseBtn = document.getElementById('mini-play-pause');
    this.mbMiniPlayIcon = this.mbMiniPlayPauseBtn?.querySelector('.mini-icon-play');
    this.mbMiniPauseIcon = this.mbMiniPlayPauseBtn?.querySelector('.mini-icon-pause');
    this.mbMiniProgress = document.getElementById('mini-progress-bar');
    this.mbMiniLikeBtn = document.getElementById('mini-like-btn');

    // Fullscreen Mobile Player Elements
    this.fsModal = document.getElementById('fullscreen-player-modal');
    this.fsAmbientBg = document.getElementById('fullscreen-ambient-bg');
    this.fsArtwork = document.getElementById('fs-artwork-img');
    this.fsTitle = document.getElementById('fs-title');
    this.fsArtist = document.getElementById('fs-artist');
    this.fsPlayPauseBtn = document.getElementById('fs-play-pause');
    this.fsPlayIcon = this.fsPlayPauseBtn?.querySelector('.fs-icon-play');
    this.fsPauseIcon = this.fsPlayPauseBtn?.querySelector('.fs-icon-pause');
    this.fsTimeCurrent = document.getElementById('fs-time-current');
    this.fsTimeDuration = document.getElementById('fs-time-duration');
    this.fsProgressFill = document.getElementById('fs-progress-fill');
    this.fsProgressThumb = document.getElementById('fs-progress-thumb');
    this.fsProgressContainer = document.getElementById('fs-progress-container');
    this.fsLikeBtn = document.getElementById('fs-like-btn');
    this.fsShuffleBtn = document.getElementById('fs-shuffle-btn');
    this.fsRepeatBtn = document.getElementById('fs-repeat-btn');
    this.fsEngineBadge = document.getElementById('fs-engine-badge');
    this.zoomShuffleBtn = document.getElementById('zoom-shuffle');
    this.zoomRepeatBtn = document.getElementById('zoom-repeat');

    // Visualizer canvas
    this.canvas = document.getElementById('visualizer-canvas');
    this.canvasCtx = this.canvas?.getContext('2d');

    // Ambient Player Visualizer Canvas & Mini Soundwave Bars
    this.ambientCanvas = document.getElementById('ambient-visualizer-bar');
    this.ambientCtx = this.ambientCanvas?.getContext('2d');
    this.playerMiniVis = document.getElementById('player-mini-vis');

    // Now Playing Sound Card Elements (Desktop & Mobile)
    this.scArtImg = document.getElementById('soundcard-art-img');
    this.scTitle = document.getElementById('soundcard-track-title');
    this.scArtist = document.getElementById('soundcard-track-artist');
    this.scEngineBadge = document.getElementById('soundcard-engine-badge');
    this.scEngineLabel = document.getElementById('soundcard-engine-label');
    this.scLikeBtn = document.getElementById('soundcard-like-btn');
    this.scVisCanvas = document.getElementById('soundcard-vis-canvas');
    this.scVisCtx = this.scVisCanvas?.getContext('2d');
    this.scBassMeter = document.getElementById('soundcard-bass-meter');
    this.scPeakMeter = document.getElementById('soundcard-peak-meter');
    this.scUpnextThumb = document.getElementById('soundcard-upnext-thumb');
    this.scUpnextTitle = document.getElementById('soundcard-upnext-title');
    this.scUpnextArtist = document.getElementById('soundcard-upnext-artist');

    this.mbScVisCanvas = document.getElementById('mobile-soundcard-vis');
    this.mbScVisCtx = this.mbScVisCanvas?.getContext('2d');

    // Default Fallback Placeholders (Monochrome Aura Cover)
    const bindFallback = (el) => {
      if (!el) return;
      el.referrerPolicy = 'no-referrer';
      el.onerror = () => {
        if (window.miraveImgFallback) {
          window.miraveImgFallback(el);
        } else {
          el.onerror = null;
          el.src = 'icons/cover-placeholder.svg?v=4.4.0';
        }
      };
    };
    bindFallback(this.dtThumb);
    bindFallback(this.mbMiniThumb);
    bindFallback(this.fsArtwork);
    bindFallback(this.scArtImg);
    bindFallback(this.scUpnextThumb);
  }

  setAlbumImg(el, url) {
    if (!el) return;
    const defaultCover = 'icons/cover-placeholder.svg?v=4.4.0';
    const safeUrl = (window.ui?.safeImgUrl ? window.ui.safeImgUrl(url) : url) || defaultCover;
    delete el.dataset.fbStep;
    delete el.dataset.fbDone;
    delete el.dataset.origSrc;
    el.referrerPolicy = 'no-referrer';
    el.onerror = () => {
      if (window.miraveImgFallback) {
        window.miraveImgFallback(el);
      } else {
        el.onerror = null;
        el.src = defaultCover;
      }
    };
    el.src = safeUrl;
  }

  restoreSettings() {
    if (!window.library) return;
    const s = window.library.getSettings();
    this.setVolume(s.volume !== undefined ? s.volume : 0.8);
    this.setRepeat(s.repeat || 'off', false);
    if (s.shuffle) this.toggleShuffle(false);
    this.crossfadeSeconds = typeof s.crossfade === 'number' ? s.crossfade : 0;

    this.fxState = {
      speed: typeof s.speed === 'number' ? s.speed : 1.0,
      pitch: typeof s.pitch === 'number' ? s.pitch : 0,
      linkSpeedPitch: !!s.linkSpeedPitch,
      reverb: typeof s.reverb === 'number' ? s.reverb : 0,
      reverbDecay: typeof s.reverbDecay === 'number' ? s.reverbDecay : 2.2,
      bassBoost: typeof s.bassBoost === 'number' ? s.bassBoost : 0,
      trebleBoost: typeof s.trebleBoost === 'number' ? s.trebleBoost : 0,
      lowpass: typeof s.lowpass === 'number' ? s.lowpass : 20000,
      spatial8d: !!s.spatial8d,
      fxPreset: s.fxPreset || 'normal',
      ambientBg: s.ambientBg !== undefined ? !!s.ambientBg : true,
      lossless: !!s.lossless,
      normalize: !!s.normalize,
      skipSilence: !!s.skipSilence
    };
    this.customEqBands = Array.isArray(s.eqBands) && s.eqBands.length === 5 ? [...s.eqBands] : [0, 0, 0, 0, 0];
    this.applyPlaybackRateAndPitch();
    this.updateFXIndicator();
    this.updateQualityBadge();
  }

  // --- Web Audio API Initialization (EQ & Spectrum) ---
  initWebAudio() {
    if (this.audioCtx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      try {
        this.audioCtx = new AudioContext({ latencyHint: 'playback' });
      } catch {
        this.audioCtx = new AudioContext();
      }

      this.audioSource = this.audioCtx.createMediaElementSource(this.audio);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.72;

      // 3-Band Equalizer Filters (lowShelf centered at 95 Hz to avoid 250 Hz mud)
      this.lowFilter = this.audioCtx.createBiquadFilter();
      this.lowFilter.type = 'lowshelf';
      this.lowFilter.frequency.value = 95;

      this.midFilter = this.audioCtx.createBiquadFilter();
      this.midFilter.type = 'peaking';
      this.midFilter.frequency.value = 1500;
      this.midFilter.Q.value = 1.0;

      this.highFilter = this.audioCtx.createBiquadFilter();
      this.highFilter.type = 'highshelf';
      this.highFilter.frequency.value = 4000;

      // Extra Tone Shaping: Clean Punchy Sub-Bass + Mud-Cut + Clarity + Treble & Lowpass
      this.fxBassFilter = this.audioCtx.createBiquadFilter();
      this.fxBassFilter.type = 'lowshelf';
      this.fxBassFilter.frequency.value = 60;

      this.fxPunchBassFilter = this.audioCtx.createBiquadFilter();
      this.fxPunchBassFilter.type = 'peaking';
      this.fxPunchBassFilter.frequency.value = 78;
      this.fxPunchBassFilter.Q.value = 1.0;

      this.fxMudCutFilter = this.audioCtx.createBiquadFilter();
      this.fxMudCutFilter.type = 'peaking';
      this.fxMudCutFilter.frequency.value = 250;
      this.fxMudCutFilter.Q.value = 1.3;
      this.fxMudCutFilter.gain.value = 0;

      this.fxBassClarityFilter = this.audioCtx.createBiquadFilter();
      this.fxBassClarityFilter.type = 'peaking';
      this.fxBassClarityFilter.frequency.value = 3600;
      this.fxBassClarityFilter.Q.value = 0.85;
      this.fxBassClarityFilter.gain.value = 0;

      // Parallel Sub-Bass Harmonic Punch (gives real speaker/headphone chest thump without mud)
      this.subHarmonicLP = this.audioCtx.createBiquadFilter();
      this.subHarmonicLP.type = 'lowpass';
      this.subHarmonicLP.frequency.value = 115;
      this.subHarmonicLP.Q.value = 0.7;

      this.subHarmonicShape = this.audioCtx.createWaveShaper();
      const shaperCurve = new Float32Array(2049);
      for (let i = 0; i < 2049; i++) {
        const x = (2 * i / 2048) - 1;
        shaperCurve[i] = Math.tanh(2.4 * x) / Math.tanh(2.4);
      }
      this.subHarmonicShape.curve = shaperCurve;
      this.subHarmonicShape.oversample = '2x';

      this.subHarmonicHP = this.audioCtx.createBiquadFilter();
      this.subHarmonicHP.type = 'highpass';
      this.subHarmonicHP.frequency.value = 38;

      this.subHarmonicGain = this.audioCtx.createGain();
      this.subHarmonicGain.gain.value = 0;

      this.fxTrebleFilter = this.audioCtx.createBiquadFilter();
      this.fxTrebleFilter.type = 'highshelf';
      this.fxTrebleFilter.frequency.value = 6000;

      this.fxLowpassFilter = this.audioCtx.createBiquadFilter();
      this.fxLowpassFilter.type = 'lowpass';
      this.fxLowpassFilter.frequency.value = 20000;
      this.fxLowpassFilter.Q.value = 0.7;

      // Reverb (Convolver + Dry/Wet)
      this.fxConvolver = this.audioCtx.createConvolver();
      this.fxConvolver.buffer = this.createReverbImpulse(this.fxState.reverbDecay || 2.2);
      this.fxDryGain = this.audioCtx.createGain();
      this.fxWetGain = this.audioCtx.createGain();
      const reverbMerge = this.audioCtx.createGain();

      // Dual-Delay Pitch Shifter (Bypassed when pitch === 0 or linkSpeedPitch === true)
      const pitchInput = this.audioCtx.createGain();
      this.fxPitchDry = this.audioCtx.createGain();
      this.fxPitchWet = this.audioCtx.createGain();
      this.fxPitchDry.gain.value = 1;
      this.fxPitchWet.gain.value = 0;
      const pitchMerge = this.audioCtx.createGain();

      const delay1 = this.audioCtx.createDelay(0.25);
      const delay2 = this.audioCtx.createDelay(0.25);
      delay1.delayTime.value = 0.085;
      delay2.delayTime.value = 0.085;
      const winGain1 = this.audioCtx.createGain();
      const winGain2 = this.audioCtx.createGain();

      // Sample-locked Hann windowing via WaveShaperNode driven by the exact sawtooth LFO
      const bufLen = 4096;
      const sawWave1 = this.audioCtx.createBuffer(1, bufLen, this.audioCtx.sampleRate);
      const sawWave2 = this.audioCtx.createBuffer(1, bufLen, this.audioCtx.sampleRate);
      const s1 = sawWave1.getChannelData(0);
      const s2 = sawWave2.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        const p1 = i / bufLen;
        const p2 = (p1 + 0.5) % 1;
        s1[i] = p1 - 0.5;
        s2[i] = p2 - 0.5;
      }

      const curveLen = 2049;
      const hannCurve = new Float32Array(curveLen);
      for (let i = 0; i < curveLen; i++) {
        const x = (2 * i / (curveLen - 1)) - 1;
        hannCurve[i] = Math.abs(x) <= 0.5 ? Math.pow(Math.cos(Math.PI * x), 2) : 0;
      }

      const mkLoopBuf = (buf) => {
        const src = this.audioCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = 0;
        src.start();
        return src;
      };

      this.fxPitchLfo1 = mkLoopBuf(sawWave1);
      this.fxPitchLfo2 = mkLoopBuf(sawWave2);

      const winShape1 = this.audioCtx.createWaveShaper();
      const winShape2 = this.audioCtx.createWaveShaper();
      winShape1.curve = hannCurve;
      winShape2.curve = hannCurve;

      this.fxPitchMod1 = this.audioCtx.createGain();
      this.fxPitchMod2 = this.audioCtx.createGain();
      this.fxPitchMod1.gain.value = 0;
      this.fxPitchMod2.gain.value = 0;

      this.fxPitchLfo1.connect(this.fxPitchMod1);
      this.fxPitchLfo2.connect(this.fxPitchMod2);
      this.fxPitchMod1.connect(delay1.delayTime);
      this.fxPitchMod2.connect(delay2.delayTime);

      winGain1.gain.value = 0;
      winGain2.gain.value = 0;
      this.fxPitchLfo1.connect(winShape1);
      this.fxPitchLfo2.connect(winShape2);
      winShape1.connect(winGain1.gain);
      winShape2.connect(winGain2.gain);

      // 8D Spatial Stereo Panner
      this.fxPanner = this.audioCtx.createStereoPanner();
      this.fxPannerLfo = this.audioCtx.createOscillator();
      this.fxPannerLfo.type = 'sine';
      this.fxPannerLfo.frequency.value = 0.18;
      this.fxPannerDepth = this.audioCtx.createGain();
      this.fxPannerDepth.gain.value = 0;
      this.fxPannerLfo.connect(this.fxPannerDepth);
      this.fxPannerDepth.connect(this.fxPanner.pan);
      this.fxPannerLfo.start();

      // Custom 5-Band Graphic EQ (60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz)
      const bandFreqs = [60, 230, 910, 3600, 14000];
      this.eqBandFilters = bandFreqs.map((freq, idx) => {
        const f = this.audioCtx.createBiquadFilter();
        f.type = idx === 0 ? 'lowshelf' : (idx === bandFreqs.length - 1 ? 'highshelf' : 'peaking');
        f.frequency.value = freq;
        f.Q.value = 1.1;
        f.gain.value = this.customEqBands?.[idx] || 0;
        return f;
      });

      // Loudness Normalization Compressor
      this.normalizeCompressor = this.audioCtx.createDynamicsCompressor();
      this.applyNormalizationState();

      // Connect graph:
      // Source -> EQ Preset -> 5-Band EQ -> Compressor -> FX Tone -> Reverb -> Pitch -> 8D -> Analyser -> Dest
      this.audioSource.connect(this.lowFilter);
      this.lowFilter.connect(this.midFilter);
      this.midFilter.connect(this.highFilter);
      let chainNode = this.highFilter;
      for (const bf of this.eqBandFilters) {
        chainNode.connect(bf);
        chainNode = bf;
      }
      chainNode.connect(this.normalizeCompressor);
      this.normalizeCompressor.connect(this.fxBassFilter);
      this.fxBassFilter.connect(this.fxPunchBassFilter);
      this.fxPunchBassFilter.connect(this.fxMudCutFilter);
      this.fxMudCutFilter.connect(this.fxBassClarityFilter);
      this.fxBassClarityFilter.connect(this.fxTrebleFilter);
      this.fxTrebleFilter.connect(this.fxLowpassFilter);

      this.fxLowpassFilter.connect(this.fxDryGain);
      this.fxLowpassFilter.connect(this.fxConvolver);
      this.fxConvolver.connect(this.fxWetGain);
      this.fxDryGain.connect(reverbMerge);
      this.fxWetGain.connect(reverbMerge);

      reverbMerge.connect(pitchInput);
      pitchInput.connect(this.fxPitchDry);
      this.fxPitchDry.connect(pitchMerge);

      pitchInput.connect(delay1);
      pitchInput.connect(delay2);
      delay1.connect(winGain1);
      delay2.connect(winGain2);
      winGain1.connect(this.fxPitchWet);
      winGain2.connect(this.fxPitchWet);
      this.fxPitchWet.connect(pitchMerge);

      // Anti-clipping headroom + transparent soft-knee limiter (keeps punchy bass without ducking vocals)
      this.eqHeadroomGain = this.audioCtx.createGain();
      this.eqHeadroomGain.gain.value = 0.92;
      this.masterLimiter = this.audioCtx.createDynamicsCompressor();
      this.masterLimiter.threshold.value = -1.0;
      this.masterLimiter.knee.value = 12.0;
      this.masterLimiter.ratio.value = 6.0;
      this.masterLimiter.attack.value = 0.004;
      this.masterLimiter.release.value = 0.12;

      pitchMerge.connect(this.fxPanner);
      this.fxPanner.connect(this.eqHeadroomGain);
      this.normalizeCompressor.connect(this.subHarmonicLP);
      this.subHarmonicLP.connect(this.subHarmonicShape);
      this.subHarmonicShape.connect(this.subHarmonicHP);
      this.subHarmonicHP.connect(this.subHarmonicGain);
      this.subHarmonicGain.connect(this.eqHeadroomGain);
      this.eqHeadroomGain.connect(this.masterLimiter);
      this.masterLimiter.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);

      // Restore EQ preset & Audio FX
      if (window.library) {
        this.setEqualizerPreset(window.library.getSettings().eqPreset || 'flat', true);
      }
      this.applyAudioFX();
      this.updateWebAudioRouting();
    } catch (e) {
      console.warn('Web Audio initialization error:', e);
    }
  }

  setEqualizerPreset(preset, fromInit = false) {
    this.initWebAudio();
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    if (!this.lowFilter || !this.midFilter || !this.highFilter) return;

    const presetBandsMap = {
      bass: [8, 5, -1, 1, 2],
      vocal: [-2, 1, 5, 4, 2],
      rock: [5, 2, -1, 3, 5],
      electronic: [7, 3, 0, 4, 6],
      acoustic: [3, 2, 2, 3, 2],
      treble: [-1, 0, 2, 5, 7],
      flat: [0, 0, 0, 0, 0]
    };
    const bands = [...(presetBandsMap[preset] || presetBandsMap.flat)];
    this.customEqBands = bands;

    // Apply preset cleanly via the 5-band EQ filters (avoid double-boosting 3-band + 5-band)
    this.lowFilter.gain.value = 0;
    this.midFilter.gain.value = 0;
    this.highFilter.gain.value = 0;
    if (this.eqBandFilters && this.audioCtx) {
      this.eqBandFilters.forEach((f, idx) => {
        f.gain.setTargetAtTime(bands[idx] || 0, this.audioCtx.currentTime, 0.02);
      });
    }
    if (window.library) {
      window.library.updateSettings({ eqPreset: preset, eqBands: bands });
    }
    if (!fromInit) {
      this.setAudioFX({
        speed: 1.0,
        pitch: 0,
        linkSpeedPitch: false,
        reverb: 0,
        bassBoost: 0,
        trebleBoost: 0,
        lowpass: 20000,
        spatial8d: false
      }, true);
      window.ui?.syncFXControls?.();
    } else {
      this.updateWebAudioRouting();
      this.updateFXIndicator();
      window.ui?.syncFXControls?.();
    }
  }

  // --- Audio FX Engine (Speed, Pitch, Reverb, Bass, Treble, Lowpass, 8D) ---
  createReverbImpulse(decaySec = 2.2) {
    if (!this.audioCtx) return null;
    const rate = this.audioCtx.sampleRate;
    const length = Math.max(rate * 0.5, Math.floor(rate * decaySec));
    const impulse = this.audioCtx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, 2.4);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  getEffectiveCurrentTime() {
    if (this._useYtFallback && this._ytPlayer?.getCurrentTime) {
      return this._ytPlayer.getCurrentTime() || 0;
    }
    return this.audio?.currentTime || 0;
  }

  getEffectiveDuration() {
    if (this._useYtFallback && this._ytPlayer?.getDuration) {
      return this._ytPlayer.getDuration() || this.currentSong?.durationSec || 0;
    }
    return (this.audio?.duration && isFinite(this.audio.duration) ? this.audio.duration : 0) || this.currentSong?.durationSec || 0;
  }

  applyPlaybackRateAndPitch() {
    if (!this.audio) return;
    const speed = Math.max(0.5, Math.min(2.0, Number(this.fxState.speed) || 1.0));
    const preserve = !this.fxState.linkSpeedPitch;
    if ('preservesPitch' in this.audio && this.audio.preservesPitch !== preserve) {
      this.audio.preservesPitch = preserve;
    }
    if ('mozPreservesPitch' in this.audio && this.audio.mozPreservesPitch !== preserve) {
      this.audio.mozPreservesPitch = preserve;
    }
    if ('webkitPreservesPitch' in this.audio && this.audio.webkitPreservesPitch !== preserve) {
      this.audio.webkitPreservesPitch = preserve;
    }
    if (Math.abs((this.audio.defaultPlaybackRate || 1) - speed) > 0.001) {
      this.audio.defaultPlaybackRate = speed;
    }
    if (Math.abs((this.audio.playbackRate || 1) - speed) > 0.001) {
      this.audio.playbackRate = speed;
    }
    if (this._useYtFallback && this._ytPlayer?.setPlaybackRate) {
      // YouTube IFrame API only supports discrete rates; snap to nearest supported step
      const supported = [0.5, 0.75, 1, 1.25, 1.5, 2];
      const closest = supported.reduce((a, b) => Math.abs(b - speed) < Math.abs(a - speed) ? b : a, 1);
      try { this._ytPlayer.setPlaybackRate(closest); } catch {}
    }
    if (window.lyricsManager) {
      window.lyricsManager.updateTime(this.getEffectiveCurrentTime());
    }
  }

  applyAudioFX() {
    this.initWebAudio();
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    this.updateWebAudioRouting();
    this.applyPlaybackRateAndPitch();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    const fx = this.fxState;

    const bassBoost = Math.max(0, Number(fx.bassBoost) || 0);
    const presetBass = (window.library?.getSettings?.().eqPreset === 'bass') ? 10 : 0;
    const effectiveBass = Math.max(bassBoost, presetBass);

    if (this.fxBassFilter) {
      this.fxBassFilter.gain.setTargetAtTime(bassBoost * 0.75, now, 0.03);
    }
    if (this.fxPunchBassFilter) {
      this.fxPunchBassFilter.gain.setTargetAtTime(bassBoost * 0.9, now, 0.03);
    }
    if (this.subHarmonicGain) {
      this.subHarmonicGain.gain.setTargetAtTime(
        effectiveBass > 0 ? Math.min(0.62, (effectiveBass / 24) * 0.58) : 0,
        now,
        0.03
      );
    }
    if (this.fxMudCutFilter) {
      // Dip 250 Hz mud proportionally so bass hits hard without sounding muffled ("mendem")
      this.fxMudCutFilter.gain.setTargetAtTime(-Math.min(5.5, effectiveBass * 0.25), now, 0.03);
    }
    if (this.fxBassClarityFilter) {
      // Presence lift keeps vocals & snare crisp over heavy bass
      this.fxBassClarityFilter.gain.setTargetAtTime(Math.min(3.5, effectiveBass * 0.16), now, 0.03);
    }
    if (this.fxTrebleFilter) {
      this.fxTrebleFilter.gain.setTargetAtTime(fx.trebleBoost || 0, now, 0.03);
    }
    if (this.fxLowpassFilter) {
      this.fxLowpassFilter.frequency.setTargetAtTime(
        Math.max(400, Math.min(20000, fx.lowpass || 20000)),
        now,
        0.04
      );
    }

    // Reverb dry/wet mix
    const wet = Math.max(0, Math.min(1, (fx.reverb || 0) / 100));
    if (this.fxDryGain && this.fxWetGain) {
      this.fxDryGain.gain.setTargetAtTime(1 - wet * 0.4, now, 0.04);
      this.fxWetGain.gain.setTargetAtTime(wet * 0.9, now, 0.04);
    }

    // 8D Spatial Pan
    if (this.fxPannerDepth && this.fxPanner) {
      if (fx.spatial8d) {
        this.fxPannerDepth.gain.setTargetAtTime(0.85, now, 0.1);
      } else {
        this.fxPannerDepth.gain.setTargetAtTime(0, now, 0.08);
        this.fxPanner.pan.setTargetAtTime(0, now, 0.08);
      }
    }

    // Granular Pitch Shifter (active only when pitch != 0 and !linkSpeedPitch)
    const semitones = fx.linkSpeedPitch ? 0 : (Number(fx.pitch) || 0);
    if (this.fxPitchDry && this.fxPitchWet && this.fxPitchLfo1 && this.fxPitchLfo2 && this.fxPitchMod1 && this.fxPitchMod2) {
      if (Math.abs(semitones) < 0.05) {
        this.fxPitchDry.gain.setTargetAtTime(1, now, 0.015);
        this.fxPitchWet.gain.setTargetAtTime(0, now, 0.015);
        this.fxPitchLfo1.playbackRate.setTargetAtTime(0, now, 0.02);
        this.fxPitchLfo2.playbackRate.setTargetAtTime(0, now, 0.02);
      } else {
        const pitchRatio = Math.pow(2, semitones / 12);
        const shiftFactor = pitchRatio - 1;
        const grainDur = 0.085; // 85ms window centered at 0.085s base delay
        const lfoFreq = Math.abs(shiftFactor) / grainDur;
        const modGain = shiftFactor >= 0 ? -grainDur : grainDur;

        // Playback rate of BufferSource drives LFO frequency:
        // 1.0 playbackRate = sampleRate / bufLen Hz, so desired lfoFreq = lfoFreq * (bufLen / sampleRate)
        const baseRate = lfoFreq * (4096 / this.audioCtx.sampleRate);
        this.fxPitchLfo1.playbackRate.setTargetAtTime(baseRate, now, 0.02);
        this.fxPitchLfo2.playbackRate.setTargetAtTime(baseRate, now, 0.02);
        this.fxPitchMod1.gain.setTargetAtTime(modGain, now, 0.02);
        this.fxPitchMod2.gain.setTargetAtTime(modGain, now, 0.02);

        this.fxPitchDry.gain.setTargetAtTime(0, now, 0.015);
        this.fxPitchWet.gain.setTargetAtTime(1, now, 0.015);
      }
    }
  }

  setAudioFX(partial, save = true) {
    const prevDecay = this.fxState.reverbDecay;
    const next = { ...this.fxState, ...partial };

    // Bi-directional Link Speed <-> Pitch (Vinyl / Tape mode)
    if (next.linkSpeedPitch) {
      if (partial.pitch !== undefined && partial.speed === undefined) {
        const clampedSpeed = Math.max(0.5, Math.min(1.75, Math.pow(2, next.pitch / 12)));
        next.speed = Number(clampedSpeed.toFixed(2));
      } else if (partial.speed !== undefined || partial.linkSpeedPitch === true) {
        const linkedPitch = 12 * Math.log2(Math.max(0.5, next.speed || 1.0));
        next.pitch = Number(Math.max(-12, Math.min(12, linkedPitch)).toFixed(1));
      }
    } else if (partial.linkSpeedPitch === false && partial.pitch === undefined) {
      // When unlinking Speed & Pitch, reset pitch to 0 so granular shifter doesn't kick in unexpectedly
      next.pitch = 0;
    }

    this.fxState = next;
    if (partial.reverbDecay !== undefined && partial.reverbDecay !== prevDecay && this.fxConvolver) {
      this.fxConvolver.buffer = this.createReverbImpulse(this.fxState.reverbDecay);
    }
    this.applyAudioFX();
    if (save && window.library) {
      window.library.updateSettings({
        speed: next.speed,
        pitch: next.pitch,
        linkSpeedPitch: next.linkSpeedPitch,
        ...partial
      });
    }
    this.updateFXIndicator();
  }

  updateFXIndicator() {
    const dot = document.getElementById('fx-active-dot');
    if (!dot) return;
    const fx = this.fxState || {};
    const eqPreset = window.library?.getSettings()?.eqPreset || 'flat';
    const isModified =
      Math.abs((fx.speed || 1) - 1) > 0.01 ||
      Math.abs(fx.pitch || 0) > 0.05 ||
      (fx.reverb || 0) > 0 ||
      (fx.bassBoost || 0) !== 0 ||
      (fx.trebleBoost || 0) !== 0 ||
      (fx.lowpass || 20000) < 19500 ||
      !!fx.spatial8d ||
      eqPreset !== 'flat';
    dot.style.display = (isModified || !!fx.lossless || !!fx.normalize || !!fx.skipSilence || (this.customEqBands || []).some(g => g !== 0)) ? 'block' : 'none';
  }

  applyNormalizationState() {
    if (!this.normalizeCompressor || !this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    if (this.fxState?.normalize) {
      this.normalizeCompressor.threshold.setTargetAtTime(-18, now, 0.02);
      this.normalizeCompressor.knee.setTargetAtTime(24, now, 0.02);
      this.normalizeCompressor.ratio.setTargetAtTime(4, now, 0.02);
      this.normalizeCompressor.attack.setTargetAtTime(0.005, now, 0.02);
      this.normalizeCompressor.release.setTargetAtTime(0.25, now, 0.02);
    } else {
      this.normalizeCompressor.threshold.setTargetAtTime(0, now, 0.02);
      this.normalizeCompressor.ratio.setTargetAtTime(1, now, 0.02);
    }
  }

  setNormalize(enabled) {
    this.fxState.normalize = !!enabled;
    if (window.library) window.library.updateSettings({ normalize: this.fxState.normalize });
    this.applyNormalizationState();
    this.updateFXIndicator();
  }

  setSkipSilence(enabled) {
    this.fxState.skipSilence = !!enabled;
    if (window.library) window.library.updateSettings({ skipSilence: this.fxState.skipSilence });
    this.updateFXIndicator();
  }

  setEQBandGain(idx, gainDb) {
    this.initWebAudio();
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    if (!this.customEqBands) this.customEqBands = [0, 0, 0, 0, 0];
    const val = Math.max(-12, Math.min(12, Number(gainDb) || 0));
    this.customEqBands[idx] = val;
    if (this.eqBandFilters && this.eqBandFilters[idx] && this.audioCtx) {
      this.eqBandFilters[idx].gain.setTargetAtTime(val, this.audioCtx.currentTime, 0.02);
    }
    this.updateWebAudioRouting();
    if (window.library) window.library.updateSettings({ eqBands: [...this.customEqBands] });
    this.updateFXIndicator();
  }

  resetCustomEQ() {
    this.customEqBands = [0, 0, 0, 0, 0];
    if (this.eqBandFilters && this.audioCtx) {
      this.eqBandFilters.forEach(f => f.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.02));
    }
    this.updateWebAudioRouting();
    if (window.library) window.library.updateSettings({ eqBands: [0, 0, 0, 0, 0] });
    this.updateFXIndicator();
  }

  _checkSilenceSkip(cur, dur) {
    if (!this.fxState?.skipSilence || !this.analyser || !this.isPlaying || !dur || !isFinite(dur)) return;
    if (!this._silenceTimeBuf) this._silenceTimeBuf = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(this._silenceTimeBuf);
    let sumSq = 0;
    for (let i = 0; i < this._silenceTimeBuf.length; i++) {
      const v = (this._silenceTimeBuf[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this._silenceTimeBuf.length);
    if (rms >= 0.005) {
      this._hadSignalThisTrack = true;
      this._silenceStartAt = 0;
      return;
    }
    // Never trigger silence skip if no audio signal was ever detected on this track (e.g. buffering/CORS)
    if (!this._hadSignalThisTrack) return;

    const now = Date.now();
    if (!this._silenceStartAt) this._silenceStartAt = now;
    const silentMs = now - this._silenceStartAt;
    if (cur < 8 && silentMs > 1500 && cur + 1.5 < dur - 3) {
      this._silenceStartAt = now - 800;
      this.audio.currentTime = cur + 1.5;
    } else if (dur - cur < 1.2 && dur - cur > 0.2 && silentMs > 1200) {
      this._silenceStartAt = 0;
      this.playNext();
    }
  }

  isFxNeutral() {
    const fx = this.fxState || {};
    const eq3Neutral =
      Math.abs(this.lowFilter?.gain?.value || 0) < 0.05 &&
      Math.abs(this.midFilter?.gain?.value || 0) < 0.05 &&
      Math.abs(this.highFilter?.gain?.value || 0) < 0.05;
    const eq5Neutral = !(this.customEqBands || []).some(v => Math.abs(v || 0) >= 0.05);
    return (
      eq3Neutral &&
      eq5Neutral &&
      (fx.low || 0) === 0 &&
      (fx.mid || 0) === 0 &&
      (fx.high || 0) === 0 &&
      (fx.bassBoost || 0) === 0 &&
      (fx.trebleBoost || 0) === 0 &&
      (!fx.lowpass || fx.lowpass >= 19500) &&
      (fx.reverb || 0) === 0 &&
      (fx.pitch || 0) === 0 &&
      !fx.spatial8d
    );
  }

  needsHeavyFx() {
    const fx = this.fxState || {};
    const semitones = fx.linkSpeedPitch ? 0 : (Number(fx.pitch) || 0);
    return (fx.reverb || 0) > 0 || Math.abs(semitones) >= 0.05 || Boolean(fx.spatial8d);
  }

  updateWebAudioRouting() {
    if (!this.audioSource || !this.lowFilter || !this.analyser) return;
    try {
      const isDirect = Boolean(this.fxState?.lossless || this.isFxNeutral());
      const isHeavy = !isDirect && this.needsHeavyFx();
      const targetMode = isDirect ? 'direct' : (isHeavy ? 'fx-heavy' : 'fx-lite');

      if (this.eqHeadroomGain && this.audioCtx) {
        const maxBoost = Math.max(
          this.lowFilter?.gain?.value || 0,
          this.midFilter?.gain?.value || 0,
          this.highFilter?.gain?.value || 0,
          this.fxState?.bassBoost || 0,
          this.fxState?.trebleBoost || 0,
          ...(this.customEqBands || [0])
        );
        const targetGain = maxBoost > 10 ? Math.max(0.72, 1 / Math.pow(10, (maxBoost - 9) / 48)) : 0.96;
        this.eqHeadroomGain.gain.setTargetAtTime(targetGain, this.audioCtx.currentTime, 0.02);
      }

      if (this._webAudioRoutingMode === targetMode) return;
      this._webAudioRoutingMode = targetMode;

      this.audioSource.disconnect();
      if (this.fxLowpassFilter && this.eqHeadroomGain && this.fxDryGain && this.fxConvolver) {
        this.fxLowpassFilter.disconnect();
        if (isHeavy) {
          this.fxLowpassFilter.connect(this.fxDryGain);
          this.fxLowpassFilter.connect(this.fxConvolver);
        } else {
          // Bypass Convolver, Pitch Shifter & StereoPanner when only EQ/Tone is active
          this.fxLowpassFilter.connect(this.eqHeadroomGain);
        }
      }
      if (isDirect) {
        // Clean direct path when lossless or all FX/EQ are neutral (prevents mobile WebAudio crackle)
        this.audioSource.connect(this.analyser);
      } else {
        this.audioSource.connect(this.lowFilter);
      }
    } catch {}
  }

  toggleLossless(enabled) {
    this.fxState.lossless = !!enabled;
    if (window.library) {
      window.library.updateSettings({ lossless: this.fxState.lossless });
    }
    this.updateWebAudioRouting();
    this.applyPlaybackRateAndPitch();
    this.updateFXIndicator();
    this.updateQualityBadge(this.currentSong);

    if (this.currentSong && !this._playingOffline && this.audio.src && !this.audio.src.startsWith('blob:')) {
      const wasPlaying = !this.audio.paused;
      const resumeTime = this.audio.currentTime || 0;
      const q = this.fxState.lossless ? '&quality=lossless' : '';
      const meta = `&title=${encodeURIComponent(this.currentSong.title || '')}&artist=${encodeURIComponent(this.currentSong.artist || '')}`;
      this.audio.src = `${window.API_BASE || ''}/api/stream?id=${encodeURIComponent(this.currentSong.id)}${q}${meta}`;
      this.audio.load();
      this.audio.addEventListener('loadedmetadata', () => {
        if (resumeTime > 0 && isFinite(this.audio.duration)) {
          this.audio.currentTime = Math.min(resumeTime, this.audio.duration);
        }
        if (wasPlaying) this.audio.play().catch(() => {});
      }, { once: true });
    }
  }

  updateQualityBadge(song = this.currentSong) {
    const badge = document.getElementById('soundcard-quality-badge');
    if (!badge) return;
    const srKhz = this.audioCtx?.sampleRate ? (this.audioCtx.sampleRate / 1000).toFixed(1).replace(/\.0$/, '') : '48';
    // Label mengikuti sumber yang benar-benar diputar, bukan sekadar pernah diunduh
    const isOffline = Boolean(this._playingOffline);
    const isLocalFlac = Boolean((song?.isLocal && song?.lossless) || (this._playingOfflineMeta?.isLocal && this._playingOfflineMeta?.lossless));
    const isBitPerfect = Boolean(this.fxState?.lossless);

    if (isLocalFlac) {
      badge.textContent = `OFFLINE • ${srKhz} kHz • FLAC`;
      badge.className = 'soundcard-quality-pill is-lossless';
    } else if (isOffline && isBitPerfect) {
      badge.textContent = `OFFLINE • ${srKhz} kHz • LOSSLESS`;
      badge.className = 'soundcard-quality-pill is-offline';
    } else if (isOffline) {
      badge.textContent = `OFFLINE • ${srKhz} kHz`;
      badge.className = 'soundcard-quality-pill is-offline';
    } else if (isBitPerfect) {
      badge.textContent = `ONLINE • ${srKhz} kHz • LOSSLESS`;
      badge.className = 'soundcard-quality-pill is-lossless';
    } else {
      badge.textContent = `ONLINE • ${srKhz} kHz`;
      badge.className = 'soundcard-quality-pill';
    }
    const zoomTag = document.getElementById('zoom-quality-tag');
    if (zoomTag) zoomTag.textContent = badge.textContent;
  }

  applyFXPreset(presetName) {
    const presets = {
      normal: {
        speed: 1.0, pitch: 0, linkSpeedPitch: false,
        reverb: 0, reverbDecay: 2.2, bassBoost: 0, trebleBoost: 0,
        lowpass: 20000, spatial8d: false, fxPreset: 'normal'
      },
      slowed: {
        speed: 0.85, pitch: -2.8, linkSpeedPitch: true,
        reverb: 45, reverbDecay: 3.0, bassBoost: 3, trebleBoost: -1,
        lowpass: 14000, spatial8d: false, fxPreset: 'slowed'
      },
      nightcore: {
        speed: 1.22, pitch: 3.4, linkSpeedPitch: true,
        reverb: 12, reverbDecay: 1.5, bassBoost: 2, trebleBoost: 4,
        lowpass: 20000, spatial8d: false, fxPreset: 'nightcore'
      },
      '8d': {
        speed: 1.0, pitch: 0, linkSpeedPitch: false,
        reverb: 28, reverbDecay: 2.4, bassBoost: 2, trebleBoost: 1,
        lowpass: 20000, spatial8d: true, fxPreset: '8d'
      },
      lofi: {
        speed: 0.94, pitch: -1.1, linkSpeedPitch: true,
        reverb: 30, reverbDecay: 2.0, bassBoost: 4, trebleBoost: -4,
        lowpass: 1900, spatial8d: false, fxPreset: 'lofi'
      }
    };
    const cfg = presets[presetName] || presets.normal;
    this.setAudioFX(cfg, true);
    return cfg;
  }

  resetAudioFX() {
    return this.applyFXPreset('normal');
  }

  // --- Dynamic Album Color Background & Engine Accent ---
  getEnginePalette() {
    const isLight = document.body.classList.contains('theme-comic');
    const isCustom = document.body.classList.contains('theme-custom');
    const syncAlbum = document.body.classList.contains('cw-sync-album');
    const albumActive = document.body.classList.contains('album-ambient-active');

    if (isCustom && (!syncAlbum || !albumActive)) {
      const cwRgb = getComputedStyle(document.documentElement).getPropertyValue('--cw-accent-rgb').trim();
      if (cwRgb) {
        const parts = cwRgb.split(',').map(n => parseInt(n.trim(), 10));
        if (parts.length === 3 && parts.every(n => !isNaN(n))) {
          const dim = parts.map(n => Math.max(20, Math.round(n * 0.65)));
          const str = `${parts[0]}, ${parts[1]}, ${parts[2]}`;
          const dimStr = `${dim[0]}, ${dim[1]}, ${dim[2]}`;
          return {
            c1Str: str,
            c2Str: dimStr,
            accentStr: str,
            isLight: false
          };
        }
      }
    }

    const c1 = this.albumColors?.c1 || (isLight ? [17, 17, 17] : [255, 255, 255]);
    const c2 = this.albumColors?.c2 || (isLight ? [255, 59, 92] : [200, 200, 215]);
    const accent = this.albumColors?.accent || (isLight ? [17, 17, 17] : [255, 255, 255]);
    return {
      c1Str: `${c1[0]}, ${c1[1]}, ${c1[2]}`,
      c2Str: `${c2[0]}, ${c2[1]}, ${c2[2]}`,
      accentStr: `${accent[0]}, ${accent[1]}, ${accent[2]}`,
      isLight
    };
  }

  // Warna cover untuk tema Liquid Glass: hue asli, dicerahkan supaya tetap terlihat di kaca gelap
  // Cover diburamkan sekali di canvas kecil, lalu dipakai sebagai latar kaca di HP.
  // Jauh lebih ringan daripada filter: blur() pada gambar seukuran layar.
  applyBlurCover(img) {
    const size = 48;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, size, size);
    const image = ctx.getImageData(0, 0, size, size);
    const px = image.data;
    for (let pass = 0; pass < 6; pass++) {
      const step = pass % 2 ? size * 4 : 4; // bergantian mendatar dan tegak
      const src = px.slice();
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4;
          const pos = pass % 2 ? y : x;
          for (let c = 0; c < 3; c++) {
            let total = 0;
            for (let d = -4; d <= 4; d++) {
              total += src[i + (Math.min(size - 1, Math.max(0, pos + d)) - pos) * step + c];
            }
            px[i + c] = total / 9;
          }
        }
      }
    }
    ctx.putImageData(image, 0, 0);
    document.documentElement.style.setProperty('--album-cover-blur', `url("${canvas.toDataURL('image/jpeg', 0.9)}")`);
  }

  applyTrueCoverColors(data) {
    const px = [];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] >= 128) px.push([data[i], data[i + 1], data[i + 2]]);
    }
    if (!px.length) return;
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const chroma = (c) => Math.max(...c) - Math.min(...c);
    const mean = (list) => [0, 1, 2].map((k) => Math.round(list.reduce((t, c) => t + c[k], 0) / list.length));
    const lift = (c, min) => {
      const max = Math.max(...c, 1);
      return max >= min ? c : c.map((v) => Math.round((v * min) / max));
    };

    const colorful = px.filter((c) => chroma(c) > 40 && Math.max(...c) > 60);
    const whites = px.filter((c) => chroma(c) < 30 && Math.min(...c) > 190);
    let picked;
    if (colorful.length >= px.length * 0.07 && whites.length < px.length * 0.45) {
      const buckets = new Map();
      for (const c of colorful) {
        const key = (c[0] >> 6) * 16 + (c[1] >> 6) * 4 + (c[2] >> 6);
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(c);
      }
      const sorted = Array.from(buckets.values()).sort((a, b) => b.length - a.length);
      picked = [mean(sorted[0])];
      for (const group of sorted) {
        if (picked.length === 3) break;
        const c = mean(group);
        if (group.length < colorful.length * 0.12) continue;
        if (picked.every((p) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) > 70)) picked.push(c);
      }
      picked = picked.map((c) => lift(c, 185));
    } else {
      // Cover hitam-putih / putih: pakai bagian terangnya, bukan rata-rata yang jadi abu gelap
      px.sort((a, b) => lum(b) - lum(a));
      const part = (from, to) => mean(px.slice(Math.floor(px.length * from), Math.ceil(px.length * to)));
      picked = [lift(part(0, 0.3), 215), lift(part(0.3, 0.6), 160), lift(part(0, 0.1), 240)];
    }

    const root = document.documentElement;
    [0, 1, 2].forEach((n) => root.style.setProperty(`--album-true-${n + 1}`, (picked[n] || picked[0]).join(', ')));
    document.body.classList.toggle('album-cover-light', lum(picked[0]) > 150);
  }

  updateAmbientAlbumTheme(thumbUrl) {
    const root = document.documentElement;
    const isLiquidGlass = () => document.body.classList.contains('theme-liquid-glass');
    const syncActiveClass = () => {
      document.body.classList.toggle('album-ambient-active', !!this.fxState.ambientBg || isLiquidGlass());
    };
    const resetColors = () => {
      root.style.removeProperty('--album-cover-blur');
      document.body.classList.remove('album-cover-light');
      if (isLiquidGlass()) {
        const c1 = [72, 78, 92];
        const c2 = [46, 52, 66];
        const accent = [165, 178, 200];
        root.style.setProperty('--album-rgb-1', c1.join(', '));
        root.style.setProperty('--album-rgb-2', c2.join(', '));
        root.style.setProperty('--album-accent-rgb', accent.join(', '));
        [1, 2, 3].forEach((n) => root.style.setProperty(`--album-true-${n}`, (n === 1 ? c1 : n === 2 ? c2 : accent).join(', ')));
        this.albumColors = { c1, c2, accent };
        this._hasValidAlbumColors = false;
        syncActiveClass();
        return;
      }
      root.style.removeProperty('--album-rgb-1');
      root.style.removeProperty('--album-rgb-2');
      root.style.removeProperty('--album-accent-rgb');
      [1, 2, 3].forEach((n) => root.style.removeProperty(`--album-true-${n}`));
      this.albumColors = { c1: [255, 255, 255], c2: [200, 200, 215], accent: [255, 255, 255] };
      this._hasValidAlbumColors = false;
      document.body.classList.remove('album-ambient-active');
    };

    if (!thumbUrl || thumbUrl.includes('cover-placeholder')) {
      this._lastAmbientThumb = '';
      resetColors();
      return;
    }

    if (this._lastAmbientThumb === thumbUrl && this._hasValidAlbumColors) {
      syncActiveClass();
      return;
    }
    this._lastAmbientThumb = thumbUrl;
    this._hasValidAlbumColors = false;
    root.style.removeProperty('--album-cover-blur');

    const alreadyProxied = thumbUrl.includes('/api/image-proxy?');
    const proxyUrl = (!alreadyProxied && thumbUrl.startsWith('http'))
      ? `${window.API_BASE || ''}/api/image-proxy?url=${encodeURIComponent(thumbUrl)}`
      : thumbUrl;

    const extractFromImage = (img) => {
      const canvas = document.createElement('canvas');
      const size = 32;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      const buckets = new Map();
      let totalR = 0, totalG = 0, totalB = 0, totalCount = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 128) continue;

        totalR += r;
        totalG += g;
        totalB += b;
        totalCount += 1;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const lum = (max + min) / 2;
        if (lum < 14 || lum > 242) continue;

        const sat = max === min ? 0 : (max - min) / (lum > 127 ? (510 - max - min) : (max + min));
        const qr = Math.round(r / 24) * 24;
        const qg = Math.round(g / 24) * 24;
        const qb = Math.round(b / 24) * 24;
        const key = `${qr},${qg},${qb}`;

        const weight = 1 + sat * 4.5;
        const entry = buckets.get(key) || { r: 0, g: 0, b: 0, weight: 0, count: 0 };
        entry.r += r;
        entry.g += g;
        entry.b += b;
        entry.weight += weight;
        entry.count += 1;
        buckets.set(key, entry);
      }

      if (totalCount === 0) {
        resetColors();
        return;
      }

      this.applyTrueCoverColors(data);
      this.applyBlurCover(img);

      const clampColor = (entry) => {
        let r = Math.round(entry.r / entry.count);
        let g = Math.round(entry.g / entry.count);
        let b = Math.round(entry.b / entry.count);
        const maxC = Math.max(r, g, b);
        if (maxC > 210) {
          const scale = 210 / maxC;
          r = Math.round(r * scale);
          g = Math.round(g * scale);
          b = Math.round(b * scale);
        }
        return [r, g, b];
      };

      let c1, c2;
      if (buckets.size > 0) {
        const sorted = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
        c1 = clampColor(sorted[0]);
        c2 = c1;
        for (let i = 1; i < sorted.length; i++) {
          const cand = clampColor(sorted[i]);
          const dist = Math.abs(cand[0] - c1[0]) + Math.abs(cand[1] - c1[1]) + Math.abs(cand[2] - c1[2]);
          if (dist > 90) {
            c2 = cand;
            break;
          }
        }
        if (c2 === c1) {
          c2 = [Math.round(c1[0] * 0.55), Math.round(c1[1] * 0.55), Math.round(c1[2] * 0.55)];
        }
      } else {
        // Fallback for very dark/bright/monochrome covers
        c1 = clampColor({ r: totalR, g: totalG, b: totalB, count: totalCount });
        c2 = [Math.round(c1[0] * 0.55), Math.round(c1[1] * 0.55), Math.round(c1[2] * 0.55)];
      }

      const boostAccent = (rgb) => {
        const maxC = Math.max(rgb[0], rgb[1], rgb[2], 1);
        const targetMax = 242;
        const scale = maxC < 140 ? targetMax / maxC : Math.min(1.35, targetMax / maxC);
        return [
          Math.min(255, Math.round(rgb[0] * scale + 18)),
          Math.min(255, Math.round(rgb[1] * scale + 18)),
          Math.min(255, Math.round(rgb[2] * scale + 18))
        ];
      };
      const accent = boostAccent(c1);

      this.albumColors = { c1, c2, accent };
      this._hasValidAlbumColors = true;
      root.style.setProperty('--album-rgb-1', `${c1[0]}, ${c1[1]}, ${c1[2]}`);
      root.style.setProperty('--album-rgb-2', `${c2[0]}, ${c2[1]}, ${c2[2]}`);
      root.style.setProperty('--album-accent-rgb', `${accent[0]}, ${accent[1]}, ${accent[2]}`);
      syncActiveClass();
    };

    let triedDirect = false;
    const loadImg = (url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this._lastAmbientThumb !== thumbUrl) return;
        try {
          extractFromImage(img);
        } catch {
          resetColors();
        }
      };
      img.onerror = () => {
        if (this._lastAmbientThumb !== thumbUrl) return;
        if (!triedDirect && url !== thumbUrl && thumbUrl.startsWith('http')) {
          triedDirect = true;
          loadImg(thumbUrl);
        } else {
          resetColors();
        }
      };
      img.src = url;
    };
    loadImg(proxyUrl);
  }

  // --- Native HTML5 Audio Event Listeners ---
  bindAudioEvents() {
    this.audio.addEventListener('play', () => {
      this.isPlaying = true;
      document.body.classList.add('music-playing');
      this.updatePlayPauseUI(true);
      if (this.currentSong) this.updateMediaSessionMetadata(this.currentSong);

      if ('mediaSession' in navigator && 'playbackState' in navigator.mediaSession) {
        navigator.mediaSession.playbackState = 'playing';
      }

      if (window.pwaInstaller) {
        window.pwaInstaller.requestWakeLock();
      }

      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      this.applyPlaybackRateAndPitch();
      this.startAmbientVisualizer();
      this.startLyricsSync();
      if (this.visualizerActive) {
        this.startVisualizerLoop();
      }
    });

    this.audio.addEventListener('pause', () => {
      if (this._useYtFallback || this._nativeBgActive) return;
      this.isPlaying = false;
      document.body.classList.remove('music-playing');
      this.updatePlayPauseUI(false);

      if ('mediaSession' in navigator && 'playbackState' in navigator.mediaSession) {
        navigator.mediaSession.playbackState = 'paused';
      }

      if (window.pwaInstaller) {
        window.pwaInstaller.releaseWakeLock();
      }

      this.stopLyricsSync();
    });

    this.audio.addEventListener('playing', () => {
      // Lagu yang baru mulai saat layar mati juga dipindah ke pemutar native
      if (document.hidden && !this._userPaused && window.MiraveMediaBridge?.startNativeBackground) {
        this.handoffToNativeBackground();
      }
      if (!this.lyricsRaf) this.startLyricsSync();
      if (this.isPlaying && !this.ambientAnimFrame) this.startAmbientVisualizer();
      if (this.isPlaying && this.visualizerActive && !this.visAnimFrame) this.startVisualizerLoop();
    });

    this.audio.addEventListener('timeupdate', () => {
      this.onTimeUpdate();
      if (window.lyricsManager && this.isPlaying) {
        window.lyricsManager.updateTime(this.audio.currentTime || 0);
      }
    });

    this.audio.addEventListener('ended', () => {
      const dur = (this.audio.duration && isFinite(this.audio.duration)) ? this.audio.duration : 0;
      const cur = this.audio.currentTime || 0;
      // Guard against premature EOF when upstream stream drops mid-song (e.g. at 0:40 or 1:30 of a 2:00 track)
      if (!this._playingOffline && !this._useYtFallback && this.currentSong && dur > 25 && cur > 2 && cur < dur - 8 && !this._prematureEndRetried) {
        this._prematureEndRetried = true;
        const resumeAt = cur;
        const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
        const song = this.currentSong;
        const qParam = this.fxState.lossless ? '&quality=lossless' : '';
        const meta = `&title=${encodeURIComponent(song.title || '')}&artist=${encodeURIComponent(song.artist || '')}${song.durationSec ? `&dur=${Math.round(song.durationSec)}` : ''}`;
        this.audio.src = `${apiBase}/api/stream?id=${encodeURIComponent(song.id)}${qParam}&refresh=1${meta}`;
        this.audio.addEventListener('loadedmetadata', () => {
          if (this.currentSong?.id === song.id) {
            try { this.audio.currentTime = resumeAt; } catch {}
            this.audio.play().catch(() => {});
          }
        }, { once: true });
        return;
      }
      this._prematureEndRetried = false;
      this.stopAmbientVisualizer();
      this.stopLyricsSync();
      this.onTrackEnded();
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (this._deferredSeekSec != null && isFinite(this._deferredSeekSec)) {
        const target = this._deferredSeekSec;
        this._deferredSeekSec = null;
        try {
          const dur = isFinite(this.audio.duration) ? this.audio.duration : target;
          this.audio.currentTime = Math.max(0, Math.min(target, dur));
        } catch {}
      }
      if (this.currentSong) this.updateMediaSessionMetadata(this.currentSong);
      this.onTimeUpdate(true);
    });

    this.audio.addEventListener('playing', () => {
      this.streamRetryCount = 0;
      if (this._streamStallTimer) {
        clearTimeout(this._streamStallTimer);
        this._streamStallTimer = null;
      }
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (this.currentSong) this.updateMediaSessionMetadata(this.currentSong);
      this.prefetchNextStream();
    });

    this.audio.addEventListener('error', (e) => {
      if (this._useYtFallback) return;
      const errCode = this.audio.error?.code;
      const errMsg = this.audio.error?.message || '';
      console.warn('Audio playback stream error:', errCode, errMsg, e);
      if (!this.currentSong || (this._loadingSongId && this._loadingSongId !== this.currentSong.id)) return;
      if (!this.streamRetryCount) this.streamRetryCount = 0;
      this.isPlaying = false;
      this.updatePlayPauseUI(false);

      // Try CORS-enabled Piped/Invidious <audio> first when running on local Node server;
      // on cloud hosts / APK skip dead public Piped/Invidious and go straight to SoundCloud/YT fallback.
      const isCloudWeb = Boolean(window.API_BASE) || !['localhost', '127.0.0.1'].includes(window.location.hostname) || window.location.port === '';
      if (this.streamRetryCount === 0) {
        this.streamRetryCount = isCloudWeb ? 2 : 1;
        if (isCloudWeb || String(this.currentSong.id).startsWith('sc_')) {
          this.startYtFallback(this.currentSong, { trySoundCloud: true });
        } else {
          this.tryInvidiousFallback(this.currentSong);
        }
        return;
      }
      if (this.streamRetryCount === 1) {
        this.streamRetryCount = 2;
        this.startYtFallback(this.currentSong);
        return;
      }

      this.isPlaying = false;
      this.updatePlayPauseUI(false);
      if (window.ui) {
        window.ui.showToast('Gagal memutar audio. Coba lagu lain.', 'error');
      }
      if ((this.queue.length > 1 && this.queueIndex < this.queue.length - 1) || this.isRadioMode) {
        setTimeout(() => this.playNext(), 1500);
      }
    });

    // Scrubber drag & click
    this.bindScrubber(this.dtProgressContainer);
    this.bindScrubber(this.fsProgressContainer);
  }

  bindScrubber(container) {
    if (!container) return;
    let isDragging = false;

    const handleSeek = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const dur = this.getEffectiveDuration();
      if (dur > 0) {
        this.seek(pos * dur);
      }
    };

    container.addEventListener('mousedown', (e) => {
      isDragging = true;
      this._isScrubbing = true;
      container.classList.add('is-scrubbing');
      handleSeek(e);
    });
    window.addEventListener('mousemove', (e) => {
      if (isDragging) handleSeek(e);
    });
    window.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        this._isScrubbing = false;
        container.classList.remove('is-scrubbing');
        this.onTimeUpdate(true);
      }
    });

    // Touch support for mobile
    container.addEventListener('touchstart', (e) => {
      isDragging = true;
      this._isScrubbing = true;
      container.classList.add('is-scrubbing');
      handleSeek(e);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (isDragging) handleSeek(e);
    }, { passive: true });
    window.addEventListener('touchend', () => {
      if (isDragging) {
        isDragging = false;
        this._isScrubbing = false;
        container.classList.remove('is-scrubbing');
        this.onTimeUpdate(true);
      }
    });
  }

  shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async populateAlgorithmQueue(seedSong, append = false, extraExcludeIds = []) {
    if (this._radioFetching || !seedSong) return;
    this._radioFetching = true;
    try {
      const profile = window.library?.getTasteProfile ? window.library.getTasteProfile() : { artists: [], genres: [], seedTracks: [] };
      const existingIds = [...new Set([...this.queue.map(s => s.id), ...extraExcludeIds])];
      const existingTitles = this.queue.map(s => s.title);

      // Include seedSong artist if valid and not already in profile
      const artists = [...(profile.artists || [])];
      if (seedSong.artist && !/^(unknown|youtube|various)/i.test(seedSong.artist)) {
        const cleanArtist = seedSong.artist.split(/[,&•]/)[0].trim();
        if (cleanArtist && !artists.some(a => a.toLowerCase() === cleanArtist.toLowerCase())) {
          artists.unshift(cleanArtist);
        }
      }

      const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
      let recs = [];

      const res = await fetch(`${apiBase}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artists: artists.slice(0, 5),
          genres: profile.genres || [],
          seedTracks: profile.seedTracks || [],
          currentSong: { id: seedSong.id, title: seedSong.title, artist: seedSong.artist },
          excludeIds: existingIds,
          excludeTitles: existingTitles
        })
      }).catch(() => null);

      if (res?.ok) {
        const data = await res.json().catch(() => null);
        recs = data?.album?.items || [];
      }

      // Fallback to search/trending when recommendations fail or return empty
      if (recs.length === 0) {
        const qArtist = (seedSong.artist || '').split(/[,&•]/)[0].trim();
        const fallbackUrl = qArtist && !/^(unknown|youtube|various)/i.test(qArtist)
          ? `${apiBase}/api/search?q=${encodeURIComponent(qArtist)}`
          : `${apiBase}/api/trending`;
        const fbRes = await fetch(fallbackUrl).catch(() => null);
        if (fbRes?.ok) {
          const fbData = await fbRes.json().catch(() => null);
          recs =
            fbData?.songs ||
            fbData?.album?.items ||
            fbData?.trending ||
            fbData?.shelves?.flatMap(s => s.tracks || []) ||
            fbData?.results ||
            fbData?.tracks ||
            [];
        }
      }

      // Local fallback from loaded Home/Search/History tracks so queue is never empty
      if (recs.length === 0) {
        recs = [
          ...(window.ui?.homePrimaryQueue || []),
          ...(window.searchManager?.currentResults || []),
          ...(window.library?.getHistory?.() || [])
        ];
      }
      if (recs.length === 0) return;

      // Ensure user didn't switch to another playlist while fetching
      if (!this.isRadioMode) return;

      const seen = new Set(this.queue.map(s => s.id));
      const newTracks = recs.filter(r => r && r.id && !seen.has(r.id));
      if (newTracks.length === 0) return;

      const randomized = this.shuffleArray(newTracks);
      this.queue.push(...randomized);
      this.originalQueue.push(...randomized);

      if (window.ui) {
        window.ui.updateQueueUI();
      }
      this.updateTrackInfoUI(this.currentSong);
    } catch (err) {
      console.warn('Algorithmic queue fetch failed:', err);
    } finally {
      this._radioFetching = false;
    }
  }

  async refreshUpcomingQueue() {
    if (!this.currentSong) return false;
    const pastAndCurrent = this.queue.slice(0, this.queueIndex + 1);
    const oldUpcoming = this.queue.slice(this.queueIndex + 1);

    if (this.isRadioMode || oldUpcoming.length === 0) {
      const oldUpcomingIds = oldUpcoming.map(s => s.id).filter(Boolean);
      this.isRadioMode = true;
      this.queue = pastAndCurrent.length > 0 ? pastAndCurrent : [this.currentSong];
      this.queueIndex = this.queue.length - 1;
      this.originalQueue = [...this.queue];
      if (window.ui) window.ui.updateQueueUI();
      await this.populateAlgorithmQueue(this.currentSong, true, oldUpcomingIds);
      if (window.ui) window.ui.updateQueueUI();
      return true;
    }

    // Playlist / Album context: reshuffle upcoming tracks
    const reshuffled = this.shuffleArray(oldUpcoming);
    this.queue = [...pastAndCurrent, ...reshuffled];
    if (window.ui) window.ui.updateQueueUI();
    this.updateTrackInfoUI(this.currentSong);
    return true;
  }

  // --- Track Loading & Playback ---
  async playSong(song, queueContext = null, isRetry = false) {
    if (!song || !song.id) return;
    this.stopYtFallback();
    if (!isRetry) this.streamRetryCount = 0;
    this._hadSignalThisTrack = false;
    this._silenceStartAt = 0;

    this.initWebAudio();
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    this.currentSong = song;
    if (queueContext === 'radio') {
      // Explicit Search / Single-track Radio -> clear old queue and build algorithmic queue
      this.isRadioMode = true;
      this.queue = [song];
      this.originalQueue = [song];
      this.queueIndex = 0;
      this.populateAlgorithmQueue(song);
    } else if (queueContext && Array.isArray(queueContext) && queueContext.length > 1) {
      // Explicit playlist / album / shelf context
      this.isRadioMode = false;
      this.originalQueue = [...queueContext];
      if (this.isShuffle) {
        const others = queueContext.filter(s => s.id !== song.id);
        this.queue = [song, ...this.shuffleArray(others)];
        this.queueIndex = 0;
      } else {
        this.queue = [...queueContext];
        this.queueIndex = this.queue.findIndex(s => s.id === song.id);
        if (this.queueIndex === -1) {
          this.queue.unshift(song);
          this.queueIndex = 0;
        }
      }
    } else if (queueContext === null && this.queue.some(s => s.id === song.id)) {
      // Navigating within existing queue (playNext, playPrev, or clicking an item in Queue drawer)
      this.queueIndex = this.queue.findIndex(s => s.id === song.id);
      if (this.isRadioMode && this.queue.length - 1 - this.queueIndex <= 2) {
        this.populateAlgorithmQueue(song, true);
      }
    } else {
      // Single track play (e.g. History, single pick) -> Algorithmic Radio Queue!
      this.isRadioMode = true;
      this.queue = [song];
      this.originalQueue = [song];
      this.queueIndex = 0;
      this.populateAlgorithmQueue(song);
    }

    // Save to user history
    if (window.library) {
      window.library.addToHistory(song);
    }

    // Update UI details immediately
    this.updateTrackInfoUI(song);

    // Update Right Drawer & Mobile Sound Card
    this.updateSoundCardUI(song);

    // Reset crossfade & set audio source to streaming endpoint
    this._crossfadeTriggered = false;
    if (this._fadeRaf) {
      cancelAnimationFrame(this._fadeRaf);
      this._fadeRaf = null;
    }
    if (this.crossfadeSeconds > 0 && !this.isMuted) {
      this.audio.volume = 0.04;
    } else {
      this.audio.volume = this.isMuted ? 0 : this.volume;
    }

    if (this._offlineObjectUrl) {
      URL.revokeObjectURL(this._offlineObjectUrl);
      this._offlineObjectUrl = null;
    }
    this._playingOffline = false;
    this._playingOfflineMeta = null;

    const offlineEntry = window.library?.getOfflineTrackBlob
      ? await window.library.getOfflineTrackBlob(song.id)
      : null;

    if (this._streamStallTimer) {
      clearTimeout(this._streamStallTimer);
      this._streamStallTimer = null;
    }
    this._resolvedStreamUrl = '';
    this._scTriedId = null;
    this._hasDirectAudioUrl = false;
    // Matikan pemutar native lama supaya dua lagu tidak bertumpuk
    if (this._nativeBgActive) {
      try { window.MiraveMediaBridge?.stopNativeBackground?.(); } catch {}
    }
    this._nativeBgActive = false;
    this._nativeFailedId = null;

    if (offlineEntry && offlineEntry.blob) {
      this._playingOffline = true;
      this._playingOfflineMeta = offlineEntry;
      this._offlineObjectUrl = URL.createObjectURL(offlineEntry.blob);
      this.audio.removeAttribute('crossorigin');
      this.audio.src = this._offlineObjectUrl;
    } else {
      const qParam = this.fxState.lossless ? '&quality=lossless' : '';
      const refreshParam = isRetry ? '&refresh=1' : '';
      const meta = `&title=${encodeURIComponent(song.title || '')}&artist=${encodeURIComponent(song.artist || '')}${song.durationSec ? `&dur=${Math.round(song.durationSec)}` : ''}`;
      const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
      if (apiBase) {
        this.audio.crossOrigin = 'anonymous';
      } else {
        this.audio.removeAttribute('crossorigin');
      }
      const streamUrl = `${apiBase}/api/stream?id=${encodeURIComponent(song.id)}${qParam}${refreshParam}${meta}`;
      this._resolvedStreamUrl = streamUrl;
      this.audio.src = streamUrl;
    }
    this._loadingSongId = song.id;
    this._userPaused = false;
    this._prematureEndRetried = false;
    this.updateQualityBadge(song);
    this.saveSessionState(0);

    // Update MediaSession immediately so lockscreen / Dynamic Island reflects the new track right away
    this.updateMediaSessionMetadata(song);

    // Load lyrics & sync lists in background before/during playback
    if (window.lyricsManager) {
      window.lyricsManager.loadLyrics(song);
    }
    if (window.ui) {
      window.ui.highlightActiveSong(song.id);
      window.ui.updateQueueUI();
    }

    if (!this._playingOffline && this._useYtFallback && document.hidden && window.MiraveMediaBridge?.startNativeBackground && this._resolvedStreamUrl) {
      this.isPlaying = true;
      this.updatePlayPauseUI(true);
      this.handoffToNativeBackground(0);
      this.prefetchNextStream();
      return;
    }

    if (!this._playingOffline && !String(song.id).startsWith('sc_')) {
      const isCloudWeb = Boolean(window.API_BASE) || !['localhost', '127.0.0.1'].includes(window.location.hostname) || window.location.port === '';
      this._streamStallTimer = setTimeout(() => {
        if (this.currentSong?.id === song.id && !this._useYtFallback && !this._nativeBgActive && this.audio.readyState < 2 && this.audio.currentTime === 0 && this.streamRetryCount === 0) {
          this.streamRetryCount = isCloudWeb ? 2 : 1;
          if (isCloudWeb) {
            this.startYtFallback(song);
          } else {
            this.tryInvidiousFallback(song);
          }
        }
      }, 12000);
    }

    try {
      this.initWebAudio();
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      await this.audio.play();
      if (this.crossfadeSeconds > 0 && !this.isMuted) {
        this.runVolumeFade(0.04, this.volume, Math.min(this.crossfadeSeconds, 3) * 1000);
      }
    } catch (err) {
      console.warn('Playback play request error:', err);
    }
  }

  togglePlayPause() {
    if (!this.currentSong) {
      if (this.queue.length > 0) {
        this.playSong(this.queue[0]);
      }
      return;
    }

    if (this._useYtFallback && this._ytPlayer?.getPlayerState) {
      const state = this._ytPlayer.getPlayerState();
      if (state === 1 || (this.isPlaying && state === 3)) {
        this._userPaused = true;
        this._ytPlayer.pauseVideo();
        this.isPlaying = false;
        document.body.classList.remove('music-playing');
        this.updatePlayPauseUI(false);
        this.stopLyricsSync();
      } else {
        this._userPaused = false;
        this._ytPlayer.playVideo();
      }
      return;
    }

    this.initWebAudio();
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    if (this.audio.paused) {
      if (this.audio.error && this.currentSong && !this._playingOffline) {
        this.playSong(this.currentSong, null, true);
        return;
      }
      this._userPaused = false;
      this.audio.play().catch(e => console.warn(e));
    } else {
      this._userPaused = true;
      this.audio.pause();
    }
  }

  async playNext() {
    if (this.queue.length === 0 && this.currentSong) {
      this.queue = [this.currentSong];
      this.queueIndex = 0;
      this.isRadioMode = true;
    }
    if (this.queue.length === 0) return;

    if (this.queueIndex + 1 < this.queue.length) {
      this.queueIndex++;
      this.playSong(this.queue[this.queueIndex]);
    } else if (this.repeatMode === 'all') {
      if (this.isShuffle && this.queue.length > 1) {
        const lastId = this.currentSong?.id;
        let reshuffled = this.shuffleArray(this.queue);
        if (reshuffled[0]?.id === lastId) {
          reshuffled.push(reshuffled.shift());
        }
        this.queue = reshuffled;
      }
      this.queueIndex = 0;
      this.playSong(this.queue[0]);
    } else if (this.currentSong) {
      // Auto-continue radio: fetch more tracks if end of queue reached
      this.isRadioMode = true;
      await this.populateAlgorithmQueue(this.currentSong, true);
      if (this.queueIndex + 1 < this.queue.length) {
        this.queueIndex++;
        this.playSong(this.queue[this.queueIndex]);
      } else {
        this.audio.pause();
        this.audio.currentTime = 0;
      }
    } else {
      // End of playlist
      this.audio.pause();
      this.audio.currentTime = 0;
    }
  }

  playPrev() {
    const cur = (this._useYtFallback && this._ytPlayer?.getCurrentTime) ? this._ytPlayer.getCurrentTime() : (this.audio?.currentTime || 0);
    if (cur > 3) {
      this.seek(0);
      return;
    }

    if (this.queueIndex > 0) {
      this.queueIndex--;
      this.playSong(this.queue[this.queueIndex]);
    } else {
      this.seek(0);
    }
  }

  triggerSeekAnimation() {
    const targets = [
      this.dtProgressContainer,
      this.fsProgressContainer,
      document.getElementById('zoom-progress-bg')
    ].filter(Boolean);
    targets.forEach((el) => {
      el.classList.remove('seek-pulse');
      void el.offsetWidth;
      el.classList.add('seek-pulse');
    });
    clearTimeout(this._seekAnimTimer);
    this._seekAnimTimer = setTimeout(() => {
      targets.forEach((el) => el.classList.remove('seek-pulse'));
    }, 340);
  }

  seek(seconds) {
    let targetSec = Number(seconds) || 0;
    let effDur = 0;
    if (this._useYtFallback && this._ytPlayer?.seekTo) {
      effDur = (this._ytPlayer.getDuration && this._ytPlayer.getDuration()) || this.currentSong?.durationSec || 999999;
      targetSec = Math.max(0, Math.min(targetSec, effDur));
      this._pendingSeekTarget = targetSec;
      this._pendingSeekUntil = Date.now() + 1800;
      this._ytPlayer.seekTo(targetSec, true);
      if (!this._isScrubbing) this.triggerSeekAnimation();
      this.onTimeUpdate(true);
      if (window.lyricsManager) window.lyricsManager.updateTime(targetSec);
    } else if (this.audio) {
      const rawDur = (this.audio.duration && isFinite(this.audio.duration)) ? this.audio.duration : 0;
      effDur = rawDur || this.currentSong?.durationSec || 999999;
      targetSec = Math.max(0, Math.min(targetSec, effDur));
      this._pendingSeekTarget = targetSec;
      this._pendingSeekUntil = Date.now() + 1800;
      if (this.audio.readyState === 0) {
        this._deferredSeekSec = targetSec;
      } else {
        this._deferredSeekSec = null;
        try {
          this.audio.currentTime = targetSec;
        } catch {}
      }
      if (!this._isScrubbing) this.triggerSeekAnimation();
      this.onTimeUpdate(true);
      if (window.lyricsManager) {
        window.lyricsManager.updateTime(targetSec);
      }
    }
    if (window.MiraveMediaBridge?.updateProgress && effDur > 0 && effDur < 999999) {
      try {
        window.MiraveMediaBridge.updateProgress(
          Math.floor(targetSec * 1000),
          Math.floor(effDur * 1000),
          Number(this.audio?.playbackRate) || 1.0
        );
      } catch {}
    }
  }

  onTrackEnded() {
    if (this.stopAfterCurrentTrack) {
      this.stopAfterCurrentTrack = false;
      this.audio.pause();
      this.audio.currentTime = 0;
      this.updateSleepTimerUI();
      if (window.ui) window.ui.showToast('Waktu tidur aktif: musik berhenti setelah lagu selesai.');
      return;
    }
    if (this.repeatMode === 'one') {
      this.audio.currentTime = 0;
      this.audio.play();
    } else {
      this.playNext();
    }
  }

  onTimeUpdate(force = false) {
    if (this._isScrubbing && !force) return;
    let cur = (this._useYtFallback && this._ytPlayer?.getCurrentTime) ? (this._ytPlayer.getCurrentTime() || 0) : (this.audio.currentTime || 0);
    if (this._pendingSeekUntil && Date.now() < this._pendingSeekUntil) {
      if (Math.abs(cur - this._pendingSeekTarget) <= 2.5) {
        this._pendingSeekUntil = 0;
      } else if (force || (cur < 1.5 && this._pendingSeekTarget > 2)) {
        cur = this._pendingSeekTarget;
      }
    }
    const dur = (this._useYtFallback && this._ytPlayer?.getDuration) ? (this._ytPlayer.getDuration() || this.currentSong?.durationSec || 0) : ((this.audio.duration && isFinite(this.audio.duration) ? this.audio.duration : 0) || this.currentSong?.durationSec || 0);
    const pct = dur > 0 ? (cur / dur) * 100 : 0;

    const curFormatted = this.formatTime(cur);
    const durFormatted = this.formatTime(dur);

    // Desktop timeline
    if (this.dtTimeCurrent) this.dtTimeCurrent.textContent = curFormatted;
    if (this.dtTimeDuration && dur > 0) this.dtTimeDuration.textContent = durFormatted;
    if (this.dtProgressFill) this.dtProgressFill.style.width = pct + '%';
    if (this.dtProgressHandle) this.dtProgressHandle.style.left = pct + '%';

    // Mobile Mini player progress
    if (this.mbMiniProgress) this.mbMiniProgress.style.width = pct + '%';

    // Mobile Fullscreen modal timeline
    if (this.fsTimeCurrent) this.fsTimeCurrent.textContent = curFormatted;
    if (this.fsTimeDuration && dur > 0) this.fsTimeDuration.textContent = durFormatted;
    if (this.fsProgressFill) this.fsProgressFill.style.width = pct + '%';
    if (this.fsProgressThumb) this.fsProgressThumb.style.left = pct + '%';

    // Apple Music Zoom timeline
    const zoomFill = document.getElementById('zoom-progress-fill');
    const zoomCur = document.getElementById('zoom-time-cur');
    const zoomRem = document.getElementById('zoom-time-rem');
    if (zoomFill) zoomFill.style.width = pct + '%';
    if (zoomCur) zoomCur.textContent = curFormatted;
    if (zoomRem) zoomRem.textContent = dur > 0 ? `-${this.formatTime(Math.max(0, dur - cur))}` : '-0:00';

    // Update synced lyrics
    if (window.lyricsManager) {
      window.lyricsManager.updateTime(cur);
    }

    // Crossfade out near end of track
    if (
      this.crossfadeSeconds > 0 &&
      !this.audio.loop &&
      !this._crossfadeTriggered &&
      this.isPlaying &&
      dur > this.crossfadeSeconds + 3 &&
      (dur - cur) <= this.crossfadeSeconds &&
      (dur - cur) > 0.15
    ) {
      this._crossfadeTriggered = true;
      const fadeMs = Math.max(400, (dur - cur) * 1000);
      this.runVolumeFade(this.isMuted ? 0 : this.audio.volume, 0.01, fadeMs, () => {
        if (this.isPlaying) {
          this.playNext();
        }
      });
    }

    this._checkSilenceSkip(cur, dur);

    // Update MediaSession & Android Dynamic Island lockscreen position state
    if (dur > 0) {
      const nowMs = Date.now();
      if (!this._lastMediaPosUpdate || nowMs - this._lastMediaPosUpdate > 1000) {
        this._lastMediaPosUpdate = nowMs;
        const rate = Number(this.audio?.playbackRate) || 1;
        const pos = Math.max(0, Math.min(cur, dur));
        if ('mediaSession' in navigator && 'setPositionState' in navigator.mediaSession) {
          try {
            navigator.mediaSession.setPositionState({
              duration: dur,
              playbackRate: rate,
              position: pos
            });
          } catch (e) {}
        }
        if (window.MiraveMediaBridge?.updateProgress) {
          try {
            window.MiraveMediaBridge.updateProgress(
              Math.floor(pos * 1000),
              Math.floor(dur * 1000),
              rate
            );
          } catch {}
        }
      }
    }
  }

  // --- Volume, Crossfade, Queue Reorder & Repeat/Shuffle Controls ---
  runVolumeFade(fromVol, toVol, durationMs, onDone) {
    if (this._fadeRaf) {
      cancelAnimationFrame(this._fadeRaf);
      this._fadeRaf = null;
    }
    if (this.isMuted) {
      this.audio.volume = 0;
      if (onDone) onDone();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / Math.max(100, durationMs));
      const eased = t * (2 - t);
      this.audio.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * eased));
      if (t < 1) {
        this._fadeRaf = requestAnimationFrame(step);
      } else {
        this._fadeRaf = null;
        if (onDone) onDone();
      }
    };
    this._fadeRaf = requestAnimationFrame(step);
  }

  setCrossfade(sec, save = true) {
    this.crossfadeSeconds = Math.max(0, Math.min(8, Number(sec) || 0));
    if (save && window.library) {
      window.library.updateSettings({ crossfade: this.crossfadeSeconds });
    }
  }

  playNextInQueue(song) {
    if (!song || !song.id) return;
    if (!this.currentSong || this.queue.length === 0) {
      this.playSong(song, 'radio');
      return;
    }
    if (this.currentSong.id === song.id) {
      window.ui?.showToast('Lagu ini sedang diputar.');
      return;
    }
    // Remove if already upcoming in queue
    for (let i = this.queue.length - 1; i > this.queueIndex; i--) {
      if (this.queue[i].id === song.id) {
        this.queue.splice(i, 1);
      }
    }
    const insertAt = Math.max(0, this.queueIndex + 1);
    this.queue.splice(insertAt, 0, song);
    if (window.ui) {
      window.ui.updateQueueUI();
      window.ui.showToast(`Akan diputar berikutnya: ${song.title}`, 'success');
    }
  }

  moveQueueItem(fromIndex, toIndex) {
    if (
      fromIndex <= this.queueIndex ||
      toIndex <= this.queueIndex ||
      fromIndex >= this.queue.length ||
      toIndex >= this.queue.length ||
      fromIndex === toIndex
    ) {
      return false;
    }
    const [item] = this.queue.splice(fromIndex, 1);
    this.queue.splice(toIndex, 0, item);
    if (window.ui) window.ui.updateQueueUI();
    return true;
  }

  removeQueueItem(index) {
    if (index <= this.queueIndex || index >= this.queue.length) return false;
    const [removed] = this.queue.splice(index, 1);
    if (window.ui) window.ui.updateQueueUI();
    if (this.currentSong) this.updateSoundCardUI(this.currentSong);
    if (removed && window.ui) {
      window.ui.showToast(`"${removed.title}" dihapus dari antrean.`);
    }
    return true;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    this.audio.volume = this.volume;
    if (this._ytPlayer?.setVolume) {
      this._ytPlayer.unMute?.();
      this._ytPlayer.setVolume(Math.round(this.volume * 100));
    }
    if (this.dtVolFill) this.dtVolFill.style.width = (this.volume * 100) + '%';
    if (this.volume === 0) {
      this.isMuted = true;
      if (this.dtVolIconHigh) this.dtVolIconHigh.style.display = 'none';
      if (this.dtVolIconMuted) this.dtVolIconMuted.style.display = 'block';
    } else {
      this.isMuted = false;
      if (this.dtVolIconHigh) this.dtVolIconHigh.style.display = 'block';
      if (this.dtVolIconMuted) this.dtVolIconMuted.style.display = 'none';
    }
    if (window.library) {
      window.library.updateSettings({ volume: this.volume });
    }
  }

  toggleMute() {
    if (this.isMuted) {
      this.setVolume(this.volume || 0.8);
    } else {
      this.audio.volume = 0;
      if (this._ytPlayer?.mute) this._ytPlayer.mute();
      this.isMuted = true;
      if (this.dtVolFill) this.dtVolFill.style.width = '0%';
      if (this.dtVolIconHigh) this.dtVolIconHigh.style.display = 'none';
      if (this.dtVolIconMuted) this.dtVolIconMuted.style.display = 'block';
    }
  }

  setRepeat(mode, save = true) {
    this.repeatMode = mode; // 'off', 'all', 'one'
    if (this.audio) {
      this.audio.loop = (mode === 'one');
    }
    const labels = {
      off: 'Ulangi: Mati',
      all: 'Ulangi: Semua Antrean',
      one: 'Ulangi: 1 Lagu (Loop)'
    };
    const updateBtn = (btn, badge) => {
      if (!btn) return;
      btn.classList.toggle('active', mode !== 'off');
      btn.classList.toggle('repeat-one', mode === 'one');
      btn.title = labels[mode] || 'Ulangi';
      if (badge) badge.style.display = mode === 'one' ? 'flex' : 'none';
    };

    updateBtn(this.dtRepeatBtn, this.dtRepeatOneBadge);
    updateBtn(this.fsRepeatBtn, this.fsRepeatBtn?.querySelector('.repeat-one-indicator'));
    updateBtn(this.zoomRepeatBtn, this.zoomRepeatBtn?.querySelector('.repeat-one-indicator'));

    if (save && window.library) {
      window.library.updateSettings({ repeat: mode });
    }
  }

  cycleRepeat() {
    let nextMode = 'off';
    if (this.repeatMode === 'off') nextMode = 'all';
    else if (this.repeatMode === 'all') nextMode = 'one';
    this.setRepeat(nextMode);
    if (window.ui) {
      const msgs = {
        off: 'Loop dimatikan',
        all: 'Loop semua antrean aktif',
        one: 'Loop 1 lagu aktif'
      };
      window.ui.showToast(msgs[nextMode]);
    }
  }

  toggleShuffle(save = true) {
    this.isShuffle = !this.isShuffle;

    if (this.queue.length > 1) {
      if (this.isShuffle) {
        if (!this.originalQueue || this.originalQueue.length === 0) {
          this.originalQueue = [...this.queue];
        }
        const cur = this.currentSong || this.queue[this.queueIndex];
        const others = this.queue.filter(s => s.id !== cur?.id);
        this.queue = cur ? [cur, ...this.shuffleArray(others)] : this.shuffleArray(this.queue);
        this.queueIndex = 0;
      } else if (this.originalQueue && this.originalQueue.length > 0) {
        this.queue = [...this.originalQueue];
        if (this.currentSong) {
          const idx = this.queue.findIndex(s => s.id === this.currentSong.id);
          this.queueIndex = idx >= 0 ? idx : 0;
        }
      }
      if (window.ui) window.ui.updateQueueUI();
      if (this.currentSong) this.updateTrackInfoUI(this.currentSong);
    }

    if (this.dtShuffleBtn) this.dtShuffleBtn.classList.toggle('active', this.isShuffle);
    if (this.fsShuffleBtn) this.fsShuffleBtn.classList.toggle('active', this.isShuffle);
    if (this.zoomShuffleBtn) this.zoomShuffleBtn.classList.toggle('active', this.isShuffle);

    if (save && window.library) {
      window.library.updateSettings({ shuffle: this.isShuffle });
      if (window.ui) {
        window.ui.showToast(this.isShuffle ? 'Acak lagu (Shuffle) aktif' : 'Acak lagu dimatikan');
      }
    }
  }

  // --- Sleep Timer ---
  setSleepTimer(minutes) {
    if (this.sleepTimerId) {
      clearTimeout(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    if (this.sleepIntervalId) {
      clearInterval(this.sleepIntervalId);
      this.sleepIntervalId = null;
    }
    this.stopAfterCurrentTrack = false;
    this.sleepEndTime = 0;

    if (!minutes || minutes <= 0) {
      this.updateSleepTimerUI();
      if (window.ui) window.ui.showToast('Pengatur waktu tidur dinonaktifkan.');
      return;
    }

    const ms = minutes * 60 * 1000;
    this.sleepEndTime = Date.now() + ms;
    this.updateSleepTimerUI(String(minutes));
    if (window.ui) window.ui.showToast(`Musik akan berhenti dalam ${minutes} menit. Mode tidur aktif.`, 'success');

    this.sleepTimerId = setTimeout(() => {
      this.sleepTimerId = null;
      this.sleepEndTime = 0;
      if (this.sleepIntervalId) {
        clearInterval(this.sleepIntervalId);
        this.sleepIntervalId = null;
      }
      this.fadeVolumeAndStop();
    }, ms);

    this.sleepIntervalId = setInterval(() => {
      this.updateSleepTimerUI(String(minutes));
    }, 1000);
  }

  setStopAfterTrack() {
    if (this.sleepTimerId) {
      clearTimeout(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    if (this.sleepIntervalId) {
      clearInterval(this.sleepIntervalId);
      this.sleepIntervalId = null;
    }
    this.sleepEndTime = 0;
    this.stopAfterCurrentTrack = true;
    this.setRepeat('off', false);
    this.updateSleepTimerUI('end-of-track');
    if (window.ui) window.ui.showToast('Musik akan berhenti setelah lagu ini selesai.', 'success');
  }

  updateSleepTimerUI(activeOpt = null) {
    const dot = document.getElementById('sleep-active-dot');
    const countdownEl = document.getElementById('sleep-timer-countdown');
    const isActive = !!this.sleepTimerId || this.stopAfterCurrentTrack;

    if (dot) dot.style.display = isActive ? 'block' : 'none';

    if (countdownEl) {
      if (this.stopAfterCurrentTrack) {
        countdownEl.style.display = 'inline-flex';
        countdownEl.textContent = 'Berhenti setelah lagu ini selesai';
      } else if (this.sleepEndTime > Date.now()) {
        const remSec = Math.max(0, Math.ceil((this.sleepEndTime - Date.now()) / 1000));
        const m = Math.floor(remSec / 60);
        const s = remSec % 60;
        countdownEl.style.display = 'inline-flex';
        countdownEl.textContent = `Sisa waktu: ${m}:${s < 10 ? '0' : ''}${s}`;
      } else {
        countdownEl.style.display = 'none';
        countdownEl.textContent = '';
      }
    }

    if (activeOpt !== null || !isActive) {
      const targetVal = isActive ? activeOpt : '0';
      document.querySelectorAll('.sleep-opt-btn').forEach(btn => {
        btn.classList.toggle('active', isActive && btn.dataset.minutes === targetVal);
      });
    }
  }

  fadeVolumeAndStop() {
    const fadeDuration = 10000; // 10 seconds fade out
    const initialVol = this.audio.volume;
    const interval = 200;
    const step = initialVol / (fadeDuration / interval);

    const fadeTimer = setInterval(() => {
      if (this.audio.volume > step) {
        this.audio.volume -= step;
      } else {
        clearInterval(fadeTimer);
        this.audio.pause();
        this.audio.volume = initialVol;
        this.updateSleepTimerUI();
      }
    }, interval);
  }

  // --- UI Synchronizations ---
  updateTrackInfoUI(song) {
    const rawThumb = song.thumbnail || 'icons/cover-placeholder.svg?v=4.4.0';
    const thumb = window.ui?.safeImgUrl ? window.ui.safeImgUrl(rawThumb) : rawThumb;
    const cssSafeThumb = thumb.replace(/["'()\\\r\n]/g, '');

    // Desktop
    this.setAlbumImg(this.dtThumb, thumb);
    if (this.dtTitle) this.dtTitle.textContent = song.title;
    if (this.dtArtist) this.dtArtist.textContent = song.artist;
    this.updateLikeButton(this.dtLikeBtn, song.id);

    // Mobile Mini Player
    this.setAlbumImg(this.mbMiniThumb, thumb);
    if (this.mbMiniTitle) this.mbMiniTitle.textContent = song.title;
    if (this.mbMiniArtist) this.mbMiniArtist.textContent = song.artist;
    this.updateLikeButton(this.mbMiniLikeBtn, song.id);

    // Mobile Fullscreen Modal
    this.setAlbumImg(this.fsArtwork, thumb);
    if (this.fsTitle) this.fsTitle.textContent = song.title;
    if (this.fsArtist) this.fsArtist.textContent = song.artist;
    if (this.fsEngineBadge) {
      this.fsEngineBadge.textContent = song.engine === 'soundcloud' ? 'SoundCloud' : (song.engine === 'youtube' ? 'YouTube Standard' : 'YouTube Music');
    }
    if (this.fsAmbientBg) {
      this.fsAmbientBg.style.backgroundImage = `url('${cssSafeThumb}')`;
    }
    const appleZoomBg = document.getElementById('apple-zoom-bg');
    if (appleZoomBg) {
      appleZoomBg.style.backgroundImage = `url('${cssSafeThumb}')`;
    }
    this.updateLikeButton(this.fsLikeBtn, song.id);

    // Update Dynamic Album Color Background
    this.updateAmbientAlbumTheme(thumb);

    // Update Right Drawer & Mobile Sound Card
    this.updateSoundCardUI(song);
  }

  updateSoundCardUI(song) {
    if (!song) return;
    const thumb = song.thumbnail || 'icons/cover-placeholder.svg?v=4.4.0';

    this.setAlbumImg(this.scArtImg, thumb);
    if (this.scTitle) this.scTitle.textContent = song.title || 'Pilih Lagu';
    if (this.scArtist) this.scArtist.textContent = song.artist || 'Mirave Audio';

    const engineText = song.engine === 'local'
      ? 'File Lokal'
      : (song.engine === 'soundcloud' ? 'SoundCloud' : (song.engine === 'youtube' ? 'YouTube Standard' : 'YouTube Music'));
    if (this.scEngineBadge) this.scEngineBadge.textContent = engineText;
    if (this.scEngineLabel) this.scEngineLabel.textContent = song.engine === 'local' ? 'Offline' : (song.engine === 'soundcloud' ? 'SoundCloud' : (song.engine === 'youtube' ? 'YouTube' : 'YT Music'));

    const aboutDesc = document.getElementById('soundcard-about-desc');
    if (aboutDesc) {
      const srKhz = this.audioCtx?.sampleRate ? (this.audioCtx.sampleRate / 1000).toFixed(1).replace(/\.0$/, '') : '48';
      const modeText = this.fxState?.lossless ? 'Lossless Audio' : `${srKhz} kHz`;
      aboutDesc.textContent = this._playingOffline
        ? `Diputar offline dari penyimpanan perangkat (${modeText}).`
        : `Audio ${modeText} • Streaming langsung dari ${engineText} tanpa iklan.`;
    }
    this.updateQualityBadge(song);

    if (this.scLikeBtn) this.updateLikeButton(this.scLikeBtn, song.id);

    // Update Up-Next Preview Card
    const nextSong = this.queue[this.queueIndex + 1] || null;
    if (nextSong) {
      this.setAlbumImg(this.scUpnextThumb, nextSong.thumbnail || 'icons/cover-placeholder.svg?v=4.4.0');
      if (this.scUpnextTitle) this.scUpnextTitle.textContent = nextSong.title;
      if (this.scUpnextArtist) this.scUpnextArtist.textContent = nextSong.artist;
    } else {
      this.setAlbumImg(this.scUpnextThumb, 'icons/cover-placeholder.svg?v=4.4.0');
      if (this.scUpnextTitle) this.scUpnextTitle.textContent = 'Akhir Antrean';
      if (this.scUpnextArtist) this.scUpnextArtist.textContent = 'Pilih lagu untuk menambah antrean';
    }
  }

  updatePlayPauseUI(playing) {
    // Desktop
    if (this.dtPlayIcon) this.dtPlayIcon.style.display = playing ? 'none' : 'block';
    if (this.dtPauseIcon) this.dtPauseIcon.style.display = playing ? 'block' : 'none';

    // Mobile Mini
    if (this.mbMiniPlayIcon) this.mbMiniPlayIcon.style.display = playing ? 'none' : 'block';
    if (this.mbMiniPauseIcon) this.mbMiniPauseIcon.style.display = playing ? 'block' : 'none';

    // Mobile Fullscreen
    if (this.fsPlayIcon) this.fsPlayIcon.style.display = playing ? 'none' : 'block';
    if (this.fsPauseIcon) this.fsPauseIcon.style.display = playing ? 'block' : 'none';

    // Apple Music Zoom Controls
    const zoomPlay = document.querySelector('#zoom-play-pause .zoom-icon-play');
    const zoomPause = document.querySelector('#zoom-play-pause .zoom-icon-pause');
    if (zoomPlay) zoomPlay.style.display = playing ? 'none' : 'block';
    if (zoomPause) zoomPause.style.display = playing ? 'block' : 'none';

    // Interactive Sound Card Artwork glow
    const artWrap = document.querySelector('.soundcard-art-wrap');
    if (artWrap) artWrap.classList.toggle('playing', playing);

    // Sync Android native foreground media service & Dynamic Island / lockscreen state
    if (window.MiraveMediaBridge?.setPlaybackState) {
      try { window.MiraveMediaBridge.setPlaybackState(Boolean(playing)); } catch {}
    }
    this.saveSessionState();
  }

  saveSessionState(overrideTime = null) {
    if (!this.currentSong) return;
    try {
      const cur = overrideTime !== null ? overrideTime : this.getEffectiveCurrentTime();
      const payload = {
        song: this.currentSong,
        queue: (this.queue || []).slice(0, 30),
        queueIndex: this.queueIndex || 0,
        isRadioMode: Boolean(this.isRadioMode),
        currentTime: isFinite(cur) ? cur : 0,
        savedAt: Date.now()
      };
      localStorage.setItem('mirave_last_session', JSON.stringify(payload));
    } catch {}
  }

  restoreLastSession() {
    if (this.currentSong) return;
    try {
      const raw = localStorage.getItem('mirave_last_session');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data?.song?.id) return;
      // Only restore recent sessions (< 24h)
      if (data.savedAt && Date.now() - data.savedAt > 86400000) return;

      this.currentSong = data.song;
      this.queue = Array.isArray(data.queue) && data.queue.length ? data.queue : [data.song];
      this.originalQueue = [...this.queue];
      this.queueIndex = Math.max(0, Math.min(this.queue.length - 1, data.queueIndex || 0));
      this.isRadioMode = data.isRadioMode !== undefined ? Boolean(data.isRadioMode) : true;

      this.updateTrackInfoUI(data.song);
      this.updateSoundCardUI(data.song);
      this.updateQualityBadge(data.song);
      this.updateMediaSessionMetadata(data.song);
      if (window.ui) {
        window.ui.highlightActiveSong(data.song.id);
        window.ui.updateQueueUI();
      }
      if (window.lyricsManager) {
        window.lyricsManager.loadLyrics(data.song);
      }

      const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
      const qParam = this.fxState?.lossless ? '&quality=lossless' : '';
      const meta = `&title=${encodeURIComponent(data.song.title || '')}&artist=${encodeURIComponent(data.song.artist || '')}${data.song.durationSec ? `&dur=${Math.round(data.song.durationSec)}` : ''}`;
      if (apiBase) this.audio.crossOrigin = 'anonymous';
      else this.audio.removeAttribute('crossorigin');
      this.audio.src = `${apiBase}/api/stream?id=${encodeURIComponent(data.song.id)}${qParam}${meta}`;

      if (data.currentTime > 1) {
        const restoreSeek = () => {
          try {
            if (isFinite(this.audio.duration) && data.currentTime < this.audio.duration) {
              this.audio.currentTime = data.currentTime;
            }
          } catch {}
        };
        this.audio.addEventListener('loadedmetadata', restoreSeek, { once: true });
      }
    } catch {}
  }

  updateLikeButton(btn, songId) {
    if (!btn || !window.library) return;
    const liked = window.library.isLiked(songId);
    btn.classList.toggle('liked', liked);
  }

  // --- Native MediaSession API (Lockscreen & Bluetooth Controls) ---
  setupMediaSession() {
    if (!('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.setActionHandler('play', () => this.togglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => this.togglePlayPause());
      navigator.mediaSession.setActionHandler('stop', () => {
        this.audio.pause();
        this.isPlaying = false;
        this.updatePlayPauseUI(false);
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => this.playNext());
      navigator.mediaSession.setActionHandler('previoustrack', () => this.playPrev());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) this.seek(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        this.seek(Math.max(0, this.audio.currentTime - (details.seekOffset || 10)));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const dur = this.audio.duration || 0;
        this.seek(Math.min(dur, this.audio.currentTime + (details.seekOffset || 10)));
      });
    } catch (e) {
      console.warn('MediaSession handler registration error:', e);
    }
  }

  updateMediaSessionMetadata(song) {
    if (!('mediaSession' in navigator) || !song) return;

    const defaultCover = 'icons/icon-512.png?v=4.6.0';
    const rawThumb = song.thumbnail || defaultCover;
    const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : window.location.origin);
    const thumbUrl = /^https?:\/\//i.test(rawThumb)
      ? `${apiBase}/api/image-proxy?url=${encodeURIComponent(rawThumb)}`
      : `${apiBase}/${rawThumb.replace(/^\/+/, '')}`;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title || 'Mirave',
      artist: song.artist || 'Mirave Audio',
      album: 'Mirave Music',
      artwork: [
        { src: thumbUrl, sizes: '192x192', type: 'image/png' },
        { src: thumbUrl, sizes: '512x512', type: 'image/png' },
        { src: 'icons/icon-512.png?v=4.6.0', sizes: '512x512', type: 'image/png' }
      ]
    });

    if ('playbackState' in navigator.mediaSession) {
      navigator.mediaSession.playbackState = this.isPlaying ? 'playing' : 'paused';
    }

    if (window.MiraveMediaBridge?.updateMetadata) {
      const nativeArtUrl = /^https?:\/\//i.test(rawThumb) ? rawThumb : thumbUrl;
      try {
        window.MiraveMediaBridge.updateMetadata(
          song.title || 'Mirave',
          song.artist || 'Mirave Audio',
          nativeArtUrl,
          Boolean(this.isPlaying)
        );
      } catch {}
    }
  }

  // --- Real-time 60fps Canvas Spectrum Visualizer ---
  startVisualizer() {
    this.initWebAudio();
    this.visualizerActive = true;
    const overlay = document.getElementById('visualizer-overlay');
    if (overlay) overlay.style.display = 'flex';
    this.resizeCanvas();
    this.startVisualizerLoop();
  }

  stopVisualizer() {
    this.visualizerActive = false;
    const overlay = document.getElementById('visualizer-overlay');
    if (overlay) overlay.style.display = 'none';
    this.stopVisualizerLoop();
  }

  resizeCanvas() {
    if (!this.canvas) return;
    const isLowRam = document.documentElement.classList.contains('low-ram');
    const dpr = isLowRam ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.offsetWidth || this.canvas.parentElement?.clientWidth || 320;
    const h = this.canvas.offsetHeight || this.canvas.parentElement?.clientHeight || 180;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
  }

  // No audio data available (YouTube IFrame playback): draw a calm ripple, never a fake beat
  isAudioActuallyPlaying() {
    if (!this.isPlaying) return false;
    if (this._useYtFallback) {
      return this._ytPlayer?.getPlayerState?.() === 1;
    }
    return Boolean(this.audio && !this.audio.paused && !this.audio.ended && this.audio.readyState >= 2 && this.audio.currentTime > 0);
  }

  // Logarithmic perceptual frequency mapping (20Hz-16kHz) so every bar tracks actual musical notes
  getPerceptualBinValue(dataArray, idx, total) {
    if (!dataArray || !dataArray.length) return 0;
    const len = dataArray.length;
    const maxUsefulBin = Math.max(8, Math.floor(len * 0.72));
    const minRatio = 1 / maxUsefulBin;
    const startFrac = Math.pow(minRatio, 1 - idx / Math.max(1, total));
    const endFrac = Math.pow(minRatio, 1 - (idx + 1) / Math.max(1, total));
    const startBin = Math.max(0, Math.min(len - 1, Math.floor(startFrac * maxUsefulBin)));
    const endBin = Math.max(startBin, Math.min(len - 1, Math.floor(endFrac * maxUsefulBin)));
    let peak = 0;
    let sum = 0;
    let count = 0;
    for (let b = startBin; b <= endBin; b++) {
      const v = dataArray[b] || 0;
      if (v > peak) peak = v;
      sum += v;
      count++;
    }
    return count > 0 ? Math.round(peak * 0.65 + (sum / count) * 0.35) : 0;
  }

  fillIdleSpectrum(arr) {
    if (!arr) return;
    const speed = Math.max(0.5, Number(this.fxState?.speed) || 1.0);
    const t = performance.now() * 0.001 * speed;
    const len = arr.length;
    for (let i = 0; i < len; i++) {
      const norm = i / Math.max(1, len - 1);
      const env = Math.exp(-norm * 2.8);
      const wave = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.32);
      const shimmer = 0.5 + 0.5 * Math.cos(t * 1.6 - i * 0.18);
      arr[i] = Math.max(6, Math.min(145, Math.round(env * (34 + 62 * wave + 24 * shimmer))));
    }
  }

  startVisualizerLoop() {
    if (this.visAnimFrame || !this.canvasCtx) return;
    this.resizeCanvas();

    const bufferLength = this.analyser ? this.analyser.frequencyBinCount : 256;
    const dataArray = new Uint8Array(bufferLength);
    if (!this.visLerpBars || this.visLerpBars.length !== 48) {
      this.visLerpBars = new Float32Array(48);
    }

    let lastFrameAt = 0;
    const draw = (now = 0) => {
      if (document.documentElement.classList.contains('low-ram') && now && (now - lastFrameAt) < 42) {
        this.visAnimFrame = requestAnimationFrame(draw);
        return;
      }
      lastFrameAt = now;
      if (document.body.classList.contains('panel-animating')) {
        this.visAnimFrame = requestAnimationFrame(draw);
        return;
      }
      if (document.hidden || !this.visualizerActive) {
        this.stopVisualizerLoop();
        return;
      }

      const actuallyPlaying = this.isAudioActuallyPlaying();
      if (actuallyPlaying) {
        if (this.analyser && !this._useYtFallback) {
          if (this.audioCtx?.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
          }
          this.analyser.getByteFrequencyData(dataArray);
        } else {
          this.fillIdleSpectrum(dataArray);
        }
      } else {
        dataArray.fill(0);
      }

      const width = this.canvas.width;
      const height = this.canvas.height;
      if (!width || !height) {
        this.visAnimFrame = requestAnimationFrame(draw);
        return;
      }
      const ctx = this.canvasCtx;

      ctx.clearRect(0, 0, width, height);

      const pal = this.getEnginePalette();
      const bgGlow = ctx.createLinearGradient(0, height, 0, 0);
      bgGlow.addColorStop(0, `rgba(${pal.accentStr}, 0.16)`);
      bgGlow.addColorStop(0.55, `rgba(${pal.c1Str}, 0.06)`);
      bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      const barCount = 48;
      const barWidth = Math.max(2, (width / barCount) * 0.75);
      const gap = (width / barCount) * 0.25;

      const grad = ctx.createLinearGradient(0, height, 0, 0);
      grad.addColorStop(0, `rgba(${pal.c2Str}, 0.42)`);
      grad.addColorStop(0.6, `rgba(${pal.c1Str}, 0.88)`);
      grad.addColorStop(1, `rgb(${pal.accentStr})`);
      ctx.fillStyle = grad;

      let maxBar = 0;
      for (let i = 0; i < barCount; i++) {
        const target = this.isPlaying ? this.getPerceptualBinValue(dataArray, i, barCount) : 0;
        const rate = this.isPlaying ? 0.38 : 0.16;
        this.visLerpBars[i] += (target - this.visLerpBars[i]) * rate;
        if (this.visLerpBars[i] > maxBar) maxBar = this.visLerpBars[i];

        const barHeight = Math.max(3, (this.visLerpBars[i] / 255) * (height * 0.85));
        const x = i * (barWidth + gap) + gap;
        const y = height - barHeight;

        if (ctx.roundRect && barHeight >= 6) {
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, [4, 4, 0, 0]);
          ctx.fill();
        } else {
          ctx.fillRect(x, y, barWidth, barHeight);
        }
      }

      if (!this.isPlaying && maxBar < 1.2) {
        this.visAnimFrame = null;
        return;
      }
      this.visAnimFrame = requestAnimationFrame(draw);
    };

    draw();
  }

  stopVisualizerLoop() {
    if (this.visAnimFrame) {
      cancelAnimationFrame(this.visAnimFrame);
      this.visAnimFrame = null;
    }
  }

  // --- Thin Ambient Player Visualizer & Live Sound Card Render Engine ---
  startAmbientVisualizer() {
    this.initWebAudio();

    if (this.ambientCanvas) {
      this.ambientCanvas.classList.add('active');
      const w = this.ambientCanvas.parentElement?.clientWidth || window.innerWidth;
      this.ambientCanvas.width = w;
      this.ambientCanvas.height = 5;
    }

    if (this.playerMiniVis) {
      this.playerMiniVis.classList.add('animating');
    }

    if (!this.ambientDataArray) {
      this.ambientDataArray = new Uint8Array(this.analyser ? this.analyser.frequencyBinCount : 128);
    }

    // Initialize smoothed lerp buffers
    if (!this.lerpSpectrum) {
      this.lerpSpectrum = new Float32Array(96);
    }

    if (this.ambientAnimFrame) return;

    // Helper to render live oscilloscope / soundwave on Sound Card canvas
    const renderSoundCardCanvas = (canvas, ctx) => {
      if (!canvas || !ctx) return;
      const w = canvas.parentElement?.clientWidth || 280;
      const h = canvas.parentElement?.clientHeight || 64;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, w, h);

      const pal = this.getEnginePalette();

      // Background subtle studio grid lines
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = pal.isLight ? 'rgba(28, 30, 36, 0.09)' : `rgba(${pal.accentStr}, 0.12)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.33); ctx.lineTo(w, h * 0.33);
      ctx.moveTo(0, h * 0.66); ctx.lineTo(w, h * 0.66);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!this.ambientDataArray) return;

      if (this.scVisMode === 'bars') {
        // Mode 2: Geometric Studio Spectrum Bars (Album Color Synced)
        const bars = 22;
        const bw = (w / bars) * 0.72;
        const gap = (w / bars) * 0.28;
        for (let i = 0; i < bars; i++) {
          const val = this.getPerceptualBinValue(this.ambientDataArray, i, bars);
          const bh = Math.max(3, (val / 255) * (h - 10));
          const x = i * (bw + gap) + gap / 2;
          const y = h - bh;

          const barGrad = ctx.createLinearGradient(0, h, 0, y);
          barGrad.addColorStop(0, `rgba(${pal.c2Str}, 0.45)`);
          barGrad.addColorStop(1, `rgba(${pal.c1Str}, 0.85)`);
          ctx.fillStyle = barGrad;
          ctx.fillRect(x, y, bw, bh);
          ctx.fillStyle = `rgb(${pal.accentStr})`;
          ctx.fillRect(x, y, bw, 2); // Album-colored peak cap
        }
      } else if (this.scVisMode === 'quantum') {
        // Mode 3: Symmetrical Center-out Quantum Wave (Album Color Synced)
        const midY = h / 2;
        const slices = 32;
        const step = w / slices;
        ctx.beginPath();
        for (let i = 0; i < slices; i++) {
          const distCenter = Math.abs(i - slices / 2) / (slices / 2);
          const bin = Math.floor((1 - distCenter) * (this.ambientDataArray.length * 0.65));
          const val = this.ambientDataArray[bin] || 0;
          const amp = (val / 255) * (h * 0.44);
          const x = i * step;
          if (i === 0) ctx.moveTo(x, midY - amp);
          else ctx.lineTo(x, midY - amp);
        }
        for (let i = slices - 1; i >= 0; i--) {
          const distCenter = Math.abs(i - slices / 2) / (slices / 2);
          const bin = Math.floor((1 - distCenter) * (this.ambientDataArray.length * 0.65));
          const val = this.ambientDataArray[bin] || 0;
          const amp = (val / 255) * (h * 0.44);
          const x = i * step;
          ctx.lineTo(x, midY + amp);
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(${pal.c1Str}, 0.28)`;
        ctx.fill();
        ctx.strokeStyle = `rgb(${pal.accentStr})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        // Mode 1: Smooth Oscilloscope Waveform with Quadratic Spline (Album Color Synced)
        const points = 28;
        const sliceW = w / (points - 1);

        // Draw Gradient Wave Fill
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let i = 0; i < points; i++) {
          const val = this.getPerceptualBinValue(this.ambientDataArray, i, points);
          const normY = h - 6 - ((val / 255) * (h - 12));
          const x = i * sliceW;
          if (i === 0) {
            ctx.lineTo(x, normY);
          } else {
            const prevX = (i - 1) * sliceW;
            const prevVal = this.getPerceptualBinValue(this.ambientDataArray, i - 1, points);
            const prevY = h - 6 - ((prevVal / 255) * (h - 12));
            const cpX = (prevX + x) / 2;
            ctx.quadraticCurveTo(cpX, prevY, x, normY);
          }
        }
        ctx.lineTo(w, h);
        ctx.closePath();

        const waveGrad = ctx.createLinearGradient(0, 0, 0, h);
        waveGrad.addColorStop(0, `rgba(${pal.c1Str}, 0.42)`);
        waveGrad.addColorStop(1, `rgba(${pal.c2Str}, 0.04)`);
        ctx.fillStyle = waveGrad;
        ctx.fill();

        // Draw Glowing Album-Colored Wave Stroke
        ctx.beginPath();
        for (let i = 0; i < points; i++) {
          const val = this.getPerceptualBinValue(this.ambientDataArray, i, points);
          const normY = h - 6 - ((val / 255) * (h - 12));
          const x = i * sliceW;
          if (i === 0) {
            ctx.moveTo(x, normY);
          } else {
            const prevX = (i - 1) * sliceW;
            const prevVal = this.getPerceptualBinValue(this.ambientDataArray, i - 1, points);
            const prevY = h - 6 - ((prevVal / 255) * (h - 12));
            const cpX = (prevX + x) / 2;
            ctx.quadraticCurveTo(cpX, prevY, x, normY);
          }
        }
        ctx.strokeStyle = `rgb(${pal.accentStr})`;
        ctx.lineWidth = 1.85;
        ctx.stroke();

        // Bottom Micro-Bar Spectrum Peaks
        const barSlots = 14;
        const barStep = w / barSlots;
        for (let b = 0; b < barSlots; b++) {
          const val = this.getPerceptualBinValue(this.ambientDataArray, b, barSlots);
          const barH = Math.max(2, (val / 255) * 16);
          ctx.fillStyle = `rgba(${pal.c1Str}, 0.55)`;
          ctx.fillRect(b * barStep + 4, h - barH, barStep - 8, barH);
        }
      }
    };

    const drawAmbient = () => {
      if (document.body.classList.contains('panel-animating')) {
        this.ambientAnimFrame = requestAnimationFrame(drawAmbient);
        return;
      }
      const actuallyPlaying = this.isAudioActuallyPlaying();
      if (this.ambientDataArray) {
        if (actuallyPlaying) {
          if (this.analyser && !this._useYtFallback) {
            if (this.audioCtx?.state === 'suspended') {
              this.audioCtx.resume().catch(() => {});
            }
            if (this.ambientDataArray.length !== this.analyser.frequencyBinCount) {
              this.ambientDataArray = new Uint8Array(this.analyser.frequencyBinCount);
            }
            this.analyser.getByteFrequencyData(this.ambientDataArray);
          } else {
            this.fillIdleSpectrum(this.ambientDataArray);
          }
        } else {
          // Smoothly decay spectrum values toward 0 when paused or buffering
          for (let k = 0; k < this.ambientDataArray.length; k++) {
            this.ambientDataArray[k] = Math.floor((this.ambientDataArray[k] || 0) * 0.72);
          }
        }

        // 1. Render Top-Border Player Bar Visualizer with Symmetrical Fluid Physics (Album Color Synced)
        if (this.ambientCanvas && this.ambientCtx) {
          if (!this.ambientCanvas.width) {
            this.ambientCanvas.width = this.ambientCanvas.parentElement?.clientWidth || window.innerWidth || 360;
            this.ambientCanvas.height = 5;
          }
          const ctx = this.ambientCtx;
          const w = this.ambientCanvas.width;
          const h = this.ambientCanvas.height;
          const pal = this.getEnginePalette();

          ctx.clearRect(0, 0, w, h);

          const barCount = 96;
          const barWidth = w / barCount;
          const halfBars = barCount / 2;

          let sumBass = 0;
          for (let b = 0; b < 8; b++) sumBass += this.ambientDataArray[b] || 0;
          const bassRatio = (sumBass / 8) / 255;

          // Subtle ambient bloom glow along player border
          ctx.fillStyle = `rgba(${pal.accentStr}, ${(0.14 + bassRatio * 0.28).toFixed(2)})`;
          ctx.fillRect(0, 0, w, 1);

          for (let i = 0; i < barCount; i++) {
            const distFromCenter = Math.abs(i - halfBars) / halfBars;
            const binIdx = Math.min(
              this.ambientDataArray.length - 1,
              Math.floor((1 - distFromCenter) * (this.ambientDataArray.length * 0.72))
            );
            const targetVal = actuallyPlaying ? (this.ambientDataArray[binIdx] || 0) : 0;
            // Smooth lerp (gentle decay when paused)
            this.lerpSpectrum[i] += (targetVal - this.lerpSpectrum[i]) * (actuallyPlaying ? 0.28 : 0.2);

            const ratio = this.lerpSpectrum[i] / 255;
            const barH = Math.max(0.8, ratio * h);

            const alpha = 0.28 + (ratio * 0.72);
            ctx.fillStyle = `rgba(${distFromCenter < 0.45 ? pal.accentStr : pal.c1Str}, ${alpha.toFixed(2)})`;
            ctx.fillRect(i * barWidth, 0, Math.max(1, barWidth - 0.4), barH);
          }
        }

        // 2. Render Sound Card Oscilloscope (Desktop & Mobile)
        if (this.scVisCanvas && this.scVisCtx) {
          renderSoundCardCanvas(this.scVisCanvas, this.scVisCtx);
        }
        if (this.mbScVisCanvas && this.mbScVisCtx) {
          renderSoundCardCanvas(this.mbScVisCanvas, this.mbScVisCtx);
        }

        // 3. Update Dynamic Sound Card Metrics
        if (!actuallyPlaying) {
          if (this.scBassMeter) this.scBassMeter.textContent = '—';
          if (this.scPeakMeter) this.scPeakMeter.textContent = '—';
        } else if (this.scBassMeter || this.scPeakMeter) {
          let sumBass = 0;
          let peak = 0;
          for (let b = 0; b < 10; b++) {
            const v = this.ambientDataArray[b] || 0;
            sumBass += v;
            if (v > peak) peak = v;
          }
          if (peak === 0) {
            if (this.scBassMeter) this.scBassMeter.textContent = '—';
            if (this.scPeakMeter) this.scPeakMeter.textContent = '—';
          } else {
            const avgBass = sumBass / 10;
            if (this.scBassMeter) {
              this.scBassMeter.textContent = avgBass > 140 ? 'POWER' : avgBass > 70 ? 'DYNAMIC' : 'CLEAN';
            }
            if (this.scPeakMeter) {
              const db = (20 * Math.log10(peak / 255)).toFixed(1) + ' dB';
              this.scPeakMeter.textContent = db;
            }
          }
        }

        // 4. Drive Mini Equalizer Bars in Track Info
        if (this.playerMiniVis) {
          const bars = this.playerMiniVis.querySelectorAll('.bar');
          if (bars.length >= 4) {
            const b0 = this.ambientDataArray[3] || 0;
            const b1 = this.ambientDataArray[10] || 0;
            const b2 = this.ambientDataArray[24] || 0;
            const b3 = this.ambientDataArray[48] || 0;
            bars[0].style.height = Math.max(3, (b0 / 255) * 12) + 'px';
            bars[1].style.height = Math.max(3, (b1 / 255) * 12) + 'px';
            bars[2].style.height = Math.max(3, (b2 / 255) * 12) + 'px';
            bars[3].style.height = Math.max(3, (b3 / 255) * 12) + 'px';
          }
        }
      }

      if (!this.isPlaying) {
        let maxRemaining = 0;
        for (let i = 0; i < (this.lerpSpectrum?.length || 0); i++) {
          if (this.lerpSpectrum[i] > maxRemaining) maxRemaining = this.lerpSpectrum[i];
        }
        if (maxRemaining < 1.2) {
          this.ambientAnimFrame = null;
          if (this.playerMiniVis) this.playerMiniVis.classList.remove('animating');
          return;
        }
      }
      this.ambientAnimFrame = requestAnimationFrame(drawAmbient);
    };

    this.ambientAnimFrame = requestAnimationFrame(drawAmbient);
  }

  stopAmbientVisualizer() {
    if (this.ambientAnimFrame) {
      cancelAnimationFrame(this.ambientAnimFrame);
      this.ambientAnimFrame = null;
    }
    if (this.ambientCanvas) {
      this.ambientCanvas.classList.remove('active');
      if (this.ambientCtx) {
        this.ambientCtx.clearRect(0, 0, this.ambientCanvas.width, this.ambientCanvas.height);
      }
    }
    if (this.playerMiniVis) {
      this.playerMiniVis.classList.remove('animating');
      const bars = this.playerMiniVis.querySelectorAll('.bar');
      bars.forEach(b => b.style.height = '3px');
    }
    if (this.scVisCanvas && this.scVisCtx) {
      this.scVisCtx.clearRect(0, 0, this.scVisCanvas.width, this.scVisCanvas.height);
    }
    if (this.mbScVisCanvas && this.mbScVisCtx) {
      this.mbScVisCtx.clearRect(0, 0, this.mbScVisCanvas.width, this.mbScVisCanvas.height);
    }
  }

  // --- High Precision Realtime Lyrics Synchronizer (60fps+ rAF) ---
  startLyricsSync() {
    this.stopLyricsSync();
    const tick = () => {
      if (this.isPlaying && window.lyricsManager) {
        if (this._useYtFallback && this._ytPlayer?.getCurrentTime) {
          window.lyricsManager.updateTime(this._ytPlayer.getCurrentTime() || 0);
        } else if (this.audio && !this.audio.paused) {
          window.lyricsManager.updateTime(this.audio.currentTime || 0);
        }
      }
      if (this.isPlaying) {
        this.lyricsRaf = requestAnimationFrame(tick);
      } else {
        this.lyricsRaf = null;
      }
    };
    this.lyricsRaf = requestAnimationFrame(tick);
  }

  stopLyricsSync() {
    if (this.lyricsRaf) {
      cancelAnimationFrame(this.lyricsRaf);
      this.lyricsRaf = null;
    }
  }

  initSoundCardInteractions() {
    // EQ Preset pills on Sound Card (Desktop & Mobile)
    const pills = document.querySelectorAll('.eq-pill');
    pills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        const preset = e.currentTarget.dataset.preset || 'flat';
        this.setEqualizerPreset(preset);
        
        // Update all pills across desktop & mobile & modal
        pills.forEach(p => p.classList.toggle('active', p.dataset.preset === preset));
        document.querySelectorAll('.eq-preset-btn').forEach(b => b.classList.toggle('active', b.dataset.preset === preset));
        
        const statusLabel = document.getElementById('soundcard-eq-status');
        if (statusLabel) {
          const names = {
            flat: 'NATURAL',
            bass: 'BASS BOOST',
            vocal: 'VOKAL JERNIH',
            treble: 'TREBLE BRIGHT'
          };
          statusLabel.textContent = names[preset] || preset.toUpperCase();
        }

        if (window.ui) {
          window.ui.showToast(`Mode Suara: ${preset.toUpperCase()}`);
        }
      });
    });

    // Share button
    const btnShare = document.getElementById('btn-soundcard-share');
    if (btnShare) {
      btnShare.addEventListener('click', () => {
        const cur = this.currentSong;
        if (cur && window.ui?.openShareModal) {
          window.ui.openShareModal(cur);
        } else if (window.ui) {
          window.ui.showToast('Putar lagu terlebih dahulu.');
        }
      });
    }

    // Quick lyrics button
    const btnLyrics = document.getElementById('btn-soundcard-lyrics');
    if (btnLyrics) {
      btnLyrics.addEventListener('click', () => {
        if (window.openAppDrawer) window.openAppDrawer('lyrics');
      });
    }

    // Visualizer mode switcher button
    const btnVisMode = document.getElementById('btn-soundcard-vis-mode');
    if (btnVisMode) {
      btnVisMode.addEventListener('click', () => this.cycleVisMode());
    }

    // Clicking Sound Card canvas to toggle visualizer mode
    if (this.scVisCanvas) {
      this.scVisCanvas.style.cursor = 'pointer';
      this.scVisCanvas.addEventListener('click', () => this.cycleVisMode());
    }
    if (this.mbScVisCanvas) {
      this.mbScVisCanvas.style.cursor = 'pointer';
      this.mbScVisCanvas.addEventListener('click', () => this.cycleVisMode());
    }
  }

  cycleVisMode() {
    const modes = ['wave', 'bars', 'quantum'];
    const nextIdx = (modes.indexOf(this.scVisMode) + 1) % modes.length;
    this.scVisMode = modes[nextIdx];
    const label = document.getElementById('label-vis-mode');
    if (label) {
      label.textContent = this.scVisMode === 'wave' ? 'Gelombang' : this.scVisMode === 'bars' ? 'Spektrum Bar' : 'Kuantum';
    }
    if (window.ui) {
      const names = { wave: 'Mode Gelombang', bars: 'Mode Spektrum Bar', quantum: 'Mode Kuantum' };
      window.ui.showToast(`Visualizer: ${names[this.scVisMode]}`);
    }
  }

  // --- YouTube IFrame Player Fallback (plays 100% of tracks when server stream is DRM/blocked) ---
  ensureYtApi() {
    if (window.YT?.Player) return Promise.resolve();
    if (this._ytApiPromise) return this._ytApiPromise;
    this._ytApiPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('YT IFrame API timeout')), 10000);
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (typeof prevReady === 'function') prevReady();
        resolve();
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Failed to load YT IFrame API'));
      };
      document.head.appendChild(tag);
    }).catch((err) => {
      this._ytApiPromise = null;
      throw err;
    });
    return this._ytApiPromise;
  }

  stopYtFallback() {
    this._useYtFallback = false;
    if (this._ytPollTimer) {
      clearInterval(this._ytPollTimer);
      this._ytPollTimer = null;
    }
    try {
      this._ytPlayer?.stopVideo?.();
    } catch {}
  }

  // Di web (Vercel) sebagian lagu YouTube tidak bisa diambil server: putar versi SoundCloud-nya
  // supaya visualizer, bass, dan EQ tetap jalan. Hanya kalau judulnya benar-benar cocok.
  async trySoundCloudSwitch(song) {
    if (!window.API_BASE && ['localhost', '127.0.0.1'].includes(window.location.hostname) && window.location.port !== '') return false;
    if (this._playingOffline || String(song.id).startsWith('sc_') || this._scTriedId === song.id) return false;
    this._scTriedId = song.id;

    const words = (t) => String(t || '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').match(/[\p{L}\p{N}]+/gu) || [];
    const variants = (t) => (String(t || '').toLowerCase().match(/slowed|sped\s*up|speed\s*up|sped|slow|pitch(?:ed)?|nightcore|reverb|remix|remixed|rmx|dj|mashup|bootleg|flip|vip|rework|cover|instrumental|karaoke|8d|bass\s*boost|live|acoustic|edit|mix|tiktok|club|house|techno|phonk|hardstyle|amapiano|lofi|lo-fi|piano|guitar|extended|prod|jedag|jedug|koplo|funkot|breakbeat|horeg|parody|remake|tribute|drill|trap|jersey|brazilian|afro|reprod/g) || [])
      .map((v) => v.replace(/\s+/g, '')).sort().join();

    const title = words(song.title);
    if (!title.length) return false;
    // Judul "Artis - Lagu" sudah memuat artisnya; selain itu nama artis juga harus cocok
    const wanted = /\s[-–—]\s/.test(song.title) ? title : title.concat(words(song.artist));

    try {
      const apiBase = window.API_BASE || '';
      const q = encodeURIComponent(wanted.join(' '));
      const res = await fetch(`${apiBase}/api/search?engine=soundcloud&q=${q}`, { signal: AbortSignal.timeout(8000) });
      const { songs = [] } = await res.json();
      const targetDur = Number(song.durationSec) || 0;
      const matches = songs.filter((hit) => {
        const have = new Set(words(`${hit.title} ${hit.artist}`));
        if (!String(hit.id).startsWith('sc_') || !wanted.every((w) => have.has(w))) return false;
        if (targetDur > 30 && hit.durationSec > 0 && Math.abs(hit.durationSec - targetDur) > 25) return false;
        return true;
      });
      const want = variants(`${song.title} ${song.artist}`);
      const match = matches.find((hit) => variants(`${hit.title} ${hit.artist}`) === want)
        || (want ? matches[0] : null);
      if (!match || this.currentSong?.id !== song.id) return false;

      const meta = `&title=${encodeURIComponent(match.title || '')}&artist=${encodeURIComponent(match.artist || '')}${match.durationSec ? `&dur=${Math.round(match.durationSec)}` : ''}`;
      if (apiBase) this.audio.crossOrigin = 'anonymous';
      else this.audio.removeAttribute('crossorigin');
      this._resolvedStreamUrl = `${apiBase}/api/stream?id=${encodeURIComponent(match.id)}${meta}`;
      this.streamRetryCount = 0; // kalau SoundCloud juga gagal, baru pindah ke pemutar YouTube
      this.audio.src = this._resolvedStreamUrl;
      if (this.scEngineLabel) this.scEngineLabel.textContent = 'SoundCloud';
      window.ui?.showToast?.('Diputar dari SoundCloud');
      await this.audio.play().catch(() => {});
      if (window.lyricsManager && this.currentSong?.id === song.id) {
        this.audio.addEventListener('loadedmetadata', () => {
          if (this.currentSong?.id === song.id && isFinite(this.audio.duration) && this.audio.duration > 0) {
            window.lyricsManager.loadLyrics({ ...song, durationSec: Math.round(this.audio.duration) });
          }
        }, { once: true });
      }
      return true;
    } catch (err) {
      console.warn('SoundCloud switch failed:', err);
      return false;
    }
  }

  // trySoundCloud hanya true kalau server benar-benar gagal, bukan sekadar lambat
  async startYtFallback(song, { trySoundCloud = false } = {}) {
    if (!song || this.currentSong?.id !== song.id) return;
    if (trySoundCloud && await this.trySoundCloudSwitch(song)) return;
    if (this.currentSong?.id !== song.id) return;
    try {
      let videoId = String(song.id);
      if (videoId.startsWith('sc_')) {
        const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
        const q = `${song.artist || ''} ${song.title || ''}`.trim();
        const sr = await fetch(`${apiBase}/api/search?q=${encodeURIComponent(q)}&engine=ytmusic`, { signal: AbortSignal.timeout(8000) });
        const sd = await sr.json();
        const match = (sd.songs || []).find(s => s.id && !String(s.id).startsWith('sc_'));
        if (!match) throw new Error('No YouTube match for SoundCloud track');
        videoId = match.id;
      }

      if (this.currentSong?.id !== song.id) return;
      await this.ensureYtApi();
      if (this.currentSong?.id !== song.id) return;

      let host = document.getElementById('yt-fallback-host');
      if (!host) {
        host = document.createElement('div');
        host.id = 'yt-fallback-host';
        host.style.cssText = 'position:fixed;width:200px;height:200px;opacity:0.001;pointer-events:none;left:-9999px;top:-9999px;z-index:-1;';
        document.body.appendChild(host);
      }

      this._useYtFallback = true;
      try {
        this.audio.pause();
        this.audio.removeAttribute('src');
      } catch {}

      if (this._ytPollTimer) clearInterval(this._ytPollTimer);
      this._ytPollTimer = setInterval(() => {
        if (this._useYtFallback && this.isPlaying) {
          this.onTimeUpdate();
        }
      }, 250);

      const handleState = (state) => {
        if (!this._useYtFallback || this.currentSong?.id !== song.id) return;
        if (state === 1) {
          this.isPlaying = true;
          this.streamRetryCount = 0;
          document.body.classList.add('music-playing');
          this.updatePlayPauseUI(true);
          if ('mediaSession' in navigator && 'playbackState' in navigator.mediaSession) {
            navigator.mediaSession.playbackState = 'playing';
          }
          if (this._ytPlayer?.setVolume) {
            if (this.isMuted) this._ytPlayer.mute?.();
            else this._ytPlayer.setVolume(Math.round(this.volume * 100));
          }
          this.applyPlaybackRateAndPitch();
          if (window.lyricsManager?.onPlaybackDurationReady) {
            window.lyricsManager.onPlaybackDurationReady(song.id, this.getEffectiveDuration());
          }
          this.startAmbientVisualizer();
          if (this.visualizerActive) {
            this.startVisualizerLoop();
          }
          this.startLyricsSync();
          this.onTimeUpdate(true);
        } else if (state === 2) {
          if (this._nativeBgActive) return;
          this.isPlaying = false;
          document.body.classList.remove('music-playing');
          this.updatePlayPauseUI(false);
          this.stopLyricsSync();
        } else if (state === 0) {
          this.stopAmbientVisualizer();
          this.stopLyricsSync();
          this.stopVisualizerLoop();
          this.onTrackEnded();
        }
      };

      this._ytStateHandler = handleState;
      const existingIframe = this._ytPlayer?.getIframe?.();
      if (this._ytPlayer?.loadVideoById && existingIframe?.src) {
        this._ytPlayer.loadVideoById(videoId);
      } else {
        if (this._ytPlayer?.destroy) {
          try { this._ytPlayer.destroy(); } catch {}
          this._ytPlayer = null;
        }
        let hostEl = document.getElementById('yt-fallback-host');
        if (!hostEl) {
          hostEl = document.createElement('div');
          hostEl.id = 'yt-fallback-host';
          hostEl.style.cssText = 'position:fixed;width:200px;height:200px;opacity:0.001;pointer-events:none;bottom:0;right:0;z-index:-1;';
          document.body.appendChild(hostEl);
        }
        this._ytPlayer = new window.YT.Player('yt-fallback-host', {
          height: '200',
          width: '200',
          videoId,
          playerVars: { autoplay: 1, controls: 0, playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: (ev) => {
              if (this._useYtFallback && this.currentSong?.id === song.id) {
                if (this.isMuted) ev.target.mute();
                else ev.target.setVolume(Math.round(this.volume * 100));
                ev.target.playVideo();
              }
            },
            onStateChange: (ev) => this._ytStateHandler(ev.data),
            onError: () => {
              if (!this._useYtFallback) return;
              this.stopYtFallback();
              this.isPlaying = false;
              this.updatePlayPauseUI(false);
              if (window.ui) window.ui.showToast('Gagal memutar audio. Coba lagu lain.', 'error');
              if ((this.queue.length > 1 && this.queueIndex < this.queue.length - 1) || this.isRadioMode) {
                setTimeout(() => this.playNext(), 1500);
              }
            }
          }
        });
      }
    } catch (err) {
      console.warn('YT fallback failed:', err.message);
      this.stopYtFallback();
      this.isPlaying = false;
      this.updatePlayPauseUI(false);
      if (window.ui) window.ui.showToast('Gagal memutar audio. Coba lagu lain.', 'error');
      if ((this.queue.length > 1 && this.queueIndex < this.queue.length - 1) || this.isRadioMode) {
        setTimeout(() => this.playNext(), 1500);
      }
    }
  }

  // --- Piped / Invidious Client-Side Audio Fallback (preserves WebAudio EQ, Speed/Pitch & real beat visualizer) ---
  async tryInvidiousFallback(songOrId) {
    const song = typeof songOrId === 'object' ? songOrId : this.currentSong;
    const videoId = typeof songOrId === 'object' ? songOrId?.id : songOrId;
    if (!videoId) return;

    const pipedInstances = [
      'https://pipedapi.kavin.rocks',
      'https://pipedapi.adminforge.de',
      'https://api.piped.private.coffee'
    ];
    const invidiousInstances = [
      'https://inv.nadeko.net',
      'https://yt.cdaut.de',
      'https://invidious.nerdvpn.de',
      'https://invidious.privacydev.net',
      'https://invidious.slipfox.xyz'
    ];

    const pipedJobs = pipedInstances.map(async (inst) => {
      const res = await fetch(`${inst}/streams/${videoId}`, { signal: AbortSignal.timeout(2800) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const streams = (data.audioStreams || []).filter(s => s?.url);
      streams.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      const picked = streams.find(s => /mp4|m4a/i.test(s.mimeType || ''))?.url || streams[0]?.url;
      if (!picked) throw new Error('No Piped audio stream');
      return picked;
    });

    const invJobs = invidiousInstances.flatMap((instance) => [
      fetch(`${instance}/latest_version?id=${videoId}&itag=140&local=true`, {
        method: 'HEAD',
        signal: AbortSignal.timeout(3500)
      }).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return `${instance}/latest_version?id=${videoId}&itag=140&local=true`;
      }),
      (async () => {
        const res = await fetch(
          `${instance}/api/v1/videos/${videoId}?fields=adaptiveFormats,videoId`,
          { signal: AbortSignal.timeout(3500) }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const formats = data.adaptiveFormats || [];
        const picked =
          formats.find(f => f.type?.startsWith('audio/mp4'))?.url ||
          formats.find(f => f.type?.startsWith('audio/webm'))?.url ||
          formats.find(f => f.audioSampleRate)?.url;
        if (!picked) throw new Error('No Invidious audio format');
        return picked;
      })()
    ]);

    try {
      const audioUrl = await Promise.any([...pipedJobs, ...invJobs]);
      if (audioUrl && this.currentSong?.id === videoId) {
        this._resolvedStreamUrl = audioUrl;
        this._hasDirectAudioUrl = true;
        if (document.hidden && window.MiraveMediaBridge?.startNativeBackground) {
          this._nativeBgActive = false;
          this.handoffToNativeBackground(this.getEffectiveCurrentTime());
          return;
        }
        this.audio.crossOrigin = 'anonymous';
        this.audio.src = audioUrl;
        this.initWebAudio();
        if (this.audioCtx?.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
        await this.audio.play();
        return;
      }
    } catch {
      // All CORS audio fallbacks failed quickly; fall back to YouTube IFrame Player
    }

    if (song && this.currentSong?.id === videoId) {
      this.streamRetryCount = 2;
      this.startYtFallback(song);
    }
  }

  prefetchNextStream() {
    const nextSong = this.queue?.[this.queueIndex + 1];
    if (!nextSong?.id || nextSong.isLocal || this._prefetchedId === nextSong.id) return;
    this._prefetchedId = nextSong.id;
    const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
    const qParam = this.fxState?.lossless ? '&quality=lossless' : '';
    const meta = `&title=${encodeURIComponent(nextSong.title || '')}&artist=${encodeURIComponent(nextSong.artist || '')}`;
    fetch(`${apiBase}/api/stream?id=${encodeURIComponent(nextSong.id)}${qParam}&prefetch=1${meta}`).catch(() => {});
  }

  handoffToNativeBackground(overrideSec = null) {
    // Audio langsung tetap di aplikasi: pemutar Android hanya membaca potongan pertama (~10 detik) stream ini
    if (!this._useYtFallback) return;
    if (!window.MiraveMediaBridge?.startNativeBackground || !this.currentSong) return;
    if (this._playingOffline || this._nativeBgActive) return;
    if (!this._useYtFallback && this._nativeFailedId === this.currentSong.id) return;

    const song = this.currentSong;
    const apiBase = window.API_BASE || ((window.location.hostname === 'localhost' && window.location.port === '') ? 'https://mirave-music.vercel.app' : '');
    const meta = `&title=${encodeURIComponent(song.title || '')}&artist=${encodeURIComponent(song.artist || '')}`;
    const qParam = this.fxState?.lossless ? '&quality=lossless' : '';
    const fallbackUrl = `${apiBase}/api/stream?id=${encodeURIComponent(song.id)}${qParam}${meta}`;

    const streamUrl = this._resolvedStreamUrl || (!this._useYtFallback && this.audio?.src?.startsWith('http') ? this.audio.src : fallbackUrl);

    const curSec = overrideSec !== null ? overrideSec : this.getEffectiveCurrentTime();
    const posMs = Math.max(0, Math.floor((isFinite(curSec) ? curSec : 0) * 1000));
    const rawThumb = song.thumbnail || '';
    const artUrl = /^https?:\/\//i.test(rawThumb) ? rawThumb : '';

    this._nativeBgActive = true;
    // Do NOT pause WebView audio yet — let native MediaPlayer prepare first and pause WebView
    // inside onNativeStarted() so there is zero silence gap on swipe-home / screen-off.
    try {
      window.MiraveMediaBridge.startNativeBackground(
        streamUrl,
        song.title || 'Mirave',
        song.artist || 'Mirave Audio',
        artUrl,
        posMs
      );
    } catch {
      this._nativeBgActive = false;
    }
  }

  onNativeStarted() {
    if (!this._nativeBgActive) return;
    try {
      if (this._useYtFallback) {
        this._ytPlayer?.pauseVideo?.();
      } else if (this.audio && !this.audio.paused) {
        this.audio.pause();
      }
    } catch {}
    this.isPlaying = true;
    this.updatePlayPauseUI(true);
  }

  returnFromNativeBackground() {
    if (!this._nativeBgActive || !window.MiraveMediaBridge?.stopNativeBackground) return;
    this._nativeBgActive = false;
    let posMs = 0;
    try {
      posMs = Number(window.MiraveMediaBridge.stopNativeBackground()) || 0;
    } catch {}
    const targetSec = posMs / 1000;
    if (this._userPaused) {
      this.isPlaying = false;
      this.updatePlayPauseUI(false);
      return;
    }
    if (this._useYtFallback && this._ytPlayer?.playVideo) {
      try {
        if (targetSec > 0.5) this._ytPlayer.seekTo?.(targetSec, true);
        this._ytPlayer.playVideo();
      } catch {}
      return;
    }
    if (this.audio?.src) {
      this.initWebAudio();
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (targetSec > 0.5 && isFinite(this.audio.duration) && targetSec < this.audio.duration) {
        try { this.audio.currentTime = targetSec; } catch {}
      }
      this.audio.play().catch(() => {});
    }
  }

  onNativeTrackEnded() {
    this._nativeBgActive = false;
    this.onTrackEnded();
  }

  onNativePlaybackError() {
    this._nativeBgActive = false;
    // Audio WebView masih ada: lanjutkan lagu yang sama, jangan dilompati
    if (!this._useYtFallback && this.audio?.src) {
      this._nativeFailedId = this.currentSong?.id;
      if (!this._userPaused && this.audio.paused) this.audio.play().catch(() => {});
      return;
    }
    if (document.hidden && (this.queue.length > 1 || this.isRadioMode)) {
      this.playNext();
      return;
    }
    if (this.currentSong && !String(this.currentSong.id).startsWith('sc_') && (this.streamRetryCount || 0) < 2) {
      this.streamRetryCount = (this.streamRetryCount || 0) + 1;
      this.tryInvidiousFallback(this.currentSong);
    } else if (this.queue.length > 1 || this.isRadioMode) {
      this.playNext();
    }
  }

  onNativePaused() {
    this._userPaused = true;
    this.isPlaying = false;
    document.body.classList.remove('music-playing');
    this.updatePlayPauseUI(false);
  }

  onNativeResumed() {
    this._userPaused = false;
    this.isPlaying = true;
    document.body.classList.add('music-playing');
    this.updatePlayPauseUI(true);
  }

  // --- Helper ---
  formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
}

window.player = new AudioPlayer();

// Keep audio seamlessly playing when app is minimized or screen is off (like Spotify).
// For direct <audio> streams (including offline & /api/stream), keep the already-buffered
// WebView audio running under the Android foreground MediaPlaybackService (WakeLock + WifiLock)
// instead of pausing & re-buffering a new MediaPlayer (which caused silence on swipe-home).
// Only hand off to native MediaPlayer when the YouTube IFrame fallback is active.
document.addEventListener('visibilitychange', () => {
  const p = window.player;
  if (!p) return;
  if (p._bgKeepAlive) {
    clearInterval(p._bgKeepAlive);
    p._bgKeepAlive = null;
  }
  if (document.hidden && p.isPlaying && !p._userPaused) {
    if (p._useYtFallback && window.MiraveMediaBridge?.startNativeBackground && !p._playingOffline) {
      p.handoffToNativeBackground();
    } else if (window.MiraveMediaBridge?.setPlaybackState) {
      try { window.MiraveMediaBridge.setPlaybackState(true); } catch {}
    }
    if (p.audioCtx?.state === 'suspended') {
      p.audioCtx.resume().catch(() => {});
    }
    p._bgKeepAlive = setInterval(() => {
      if (!document.hidden || !p.isPlaying || p._userPaused) {
        clearInterval(p._bgKeepAlive);
        p._bgKeepAlive = null;
        return;
      }
      if (p.audioCtx?.state === 'suspended') {
        p.audioCtx.resume().catch(() => {});
      }
      if (!p._nativeBgActive && !p._useYtFallback && p.audio?.src && p.audio.paused) {
        p.audio.play().catch(() => {});
      }
    }, 800);
  } else if (!document.hidden) {
    if (p._nativeBgActive) {
      p.returnFromNativeBackground();
    } else if (p.isPlaying) {
      if (p.audioCtx?.state === 'suspended') {
        p.audioCtx.resume().catch(() => {});
      }
      if (p.currentSong) p.updateMediaSessionMetadata(p.currentSong);
      if (!p.ambientAnimFrame) p.startAmbientVisualizer();
      if (p.visualizerActive && !p.visAnimFrame) p.startVisualizerLoop();
    }
  }
});
