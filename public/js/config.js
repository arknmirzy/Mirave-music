/**
 * Mirave Music — Mobile / Cloud Backend Configuration
 * In browser/localhost mode, window.API_BASE stays '' (same-origin).
 * Inside the Android Capacitor APK, it connects to your deployed cloud server (e.g. Render)
 * or a custom server URL saved in localStorage ('mirave_api_base').
 */
(function initApiBase() {
  const isCapacitor = Boolean(window.Capacitor?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
  // Penanda untuk gaya khusus aplikasi Android & Mode Hemat RAM (Desktop Electron)
  if (isCapacitor) document.documentElement.classList.add('is-apk');
  const isElectron = /Electron/i.test(navigator.userAgent);
  const lowRamPref = localStorage.getItem('mirave_low_ram');
  if ((isElectron && lowRamPref !== '0') || lowRamPref === '1') {
    document.documentElement.classList.add('low-ram');
  }
  if ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4) {
    document.documentElement.classList.add('is-lite');
  }
  const saved = (localStorage.getItem('mirave_api_base') || '').trim().replace(/\/+$/, '');
  const defaultCloudUrl = 'https://mirave-music.vercel.app';
  if (saved) {
    window.API_BASE = saved;
  } else if (isCapacitor || (window.location.hostname === 'localhost' && window.location.port === '')) {
    window.API_BASE = defaultCloudUrl;
  } else {
    window.API_BASE = '';
  }

  window.setMiraveServerUrl = function (url) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem('mirave_api_base', clean);
    else localStorage.removeItem('mirave_api_base');
    window.location.reload();
  };
})();
