import express from 'express';
import os from 'os';
import { isIP } from 'net';
import path from 'path';
import { exec } from 'child_process';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import ytSearch from 'yt-search';
import { Ytdl } from '@distube/ytdl-core';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const ytdlClient = new Ytdl(
  process.env.YT_COOKIE ? { cookie: process.env.YT_COOKIE } : undefined
);

// In-memory bounded caches for maximum speed and 0 lag
const streamUrlCache = new Map(); // id -> { url, mimeType, contentLength, expiresAt }
const searchCache = new Map();    // queryKey -> { data, expiresAt }
const lyricsCache = new Map();    // trackKey -> { syncedLyrics, plainLyrics }
const trendingCache = { data: null, expiresAt: 0 };

const IS_EMBEDDED = process.env.MIRAVE_EMBEDDED === '1';

function setBoundedCache(map, key, value, maxSize = 120) {
  const effectiveMax = IS_EMBEDDED ? Math.min(maxSize, 25) : maxSize;
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > effectiveMax) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
    else break;
  }
}

app.disable('x-powered-by');
app.set('query parser', 'simple');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
  );
  next();
});

// Strict Origin / CORS & CSRF protection
function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (origin === 'capacitor://localhost' || origin === 'ionic://localhost') return true;
  try {
    const u = new URL(origin);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1') return true;
    if (h === 'mirave-music.vercel.app') return true;
    // Deployment preview: origin harus sama dengan alamat yang sedang diakses
    const reqHost = String((process.env.VERCEL && req.headers['x-forwarded-host']) || req.headers.host || '').toLowerCase();
    if (u.host.toLowerCase() === reqHost) return true;
    // Harus benar-benar alamat IP lokal, bukan domain seperti 10.contoh.com
    if (isIP(h) === 4 && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return true;
    const extra = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    return extra.includes(origin);
  } catch {
    return false;
  }
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin, req)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    const fetchSite = req.headers['sec-fetch-site'];
    if (fetchSite === 'cross-site' && !origin) {
      return res.status(403).json({ error: 'Cross-site request rejected' });
    }
  }
  next();
});

// Rate limiter for API protection
const rateBuckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of rateBuckets.entries()) {
    if (now > b.resetAt) rateBuckets.delete(k);
  }
  for (const [k, v] of streamUrlCache.entries()) {
    if (v?.expiresAt && now > v.expiresAt) streamUrlCache.delete(k);
  }
  for (const [k, v] of searchCache.entries()) {
    if (v?.expiresAt && now > v.expiresAt) searchCache.delete(k);
  }
  for (const [k, v] of hlsAudioCache.entries()) {
    if (v?.expiresAt && now > v.expiresAt) hlsAudioCache.delete(k);
  }
}, 60_000).unref();

let limiterCount = 0;
function rateLimit(maxReqs, windowMs) {
  const limiterId = ++limiterCount;
  return (req, res, next) => {
    const fwd = process.env.VERCEL ? req.headers['x-forwarded-for']?.split(',')[0]?.trim() : '';
    const rawIp = (fwd || req.socket?.remoteAddress || '127.0.0.1').toString().replace(/^::ffff:/, '');
    // Express tidak membedakan huruf besar atau garis miring di akhir, jadi kuncinya disamakan
    const route = `${req.baseUrl}${req.path}`.toLowerCase().replace(/\/+$/, '');
    const key = `${limiterId}:${rawIp}:${route}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      setBoundedCache(rateBuckets, key, bucket, 5000);
    }
    bucket.count += 1;
    if (bucket.count > maxReqs) {
      return res.status(429).json({ error: 'Too many requests, please slow down.' });
    }
    next();
  };
}

app.use(express.json({ limit: '64kb' }));
// Disable caching in development so browser always gets the newest CSS/JS immediately
app.use(express.static(path.join(__dirname, 'public'), {
  dotfiles: 'deny',
  maxAge: 0,
  etag: false,
  lastModified: false,
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));
app.use('/public', express.static(path.join(__dirname, 'public'), { dotfiles: 'deny' }));
app.use('/api', rateLimit(180, 60_000));

// Semua parameter URL harus teks biasa; parameter ganda membuat server error
app.use('/api', (req, res, next) => {
  if (Object.values(req.query).some((v) => typeof v !== 'string')) {
    return res.status(400).json({ error: 'Invalid query parameter' });
  }
  next();
});

// Audio tidak boleh dipakai situs lain (menghabiskan kuota server)
function blockForeignSites(req, res, next) {
  const site = req.headers['sec-fetch-site'];
  if (site === 'same-origin' || site === 'same-site') return next();
  let source = req.headers.origin || '';
  if (!source && req.headers.referer) {
    try { source = new URL(req.headers.referer).origin; } catch {}
  }
  // Tanpa asal sama sekali: pemutar native Android atau alamat yang diketik langsung
  const allowed = source ? isAllowedOrigin(source, req) : site !== 'cross-site';
  if (!allowed) return res.status(403).json({ error: 'Origin not allowed' });
  next();
}
app.use(['/api/stream', '/api/download'], blockForeignSites);
app.use('/api/download', rateLimit(30, 60_000));
app.use('/api/import-playlist', rateLimit(5, 60_000));

// Helper: Get local network IP (prioritize real Wi-Fi/LAN over Docker/VPN/virtual adapters)
function getLocalNetworkIp() {
  const nets = os.networkInterfaces();
  const candidates = [];
  const skipRegex = /^(docker|br-|veth|vbox|vmnet|virbr|tun|tap|wg|tailscale|zt)/i;

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family !== 'IPv4' || net.internal) continue;
      let score = 0;
      if (skipRegex.test(name)) score -= 100;
      if (/^(wlan|wlp|wi-?fi|en0|eth|enp|eno)/i.test(name)) score += 30;
      if (net.address.startsWith('192.168.')) score += 20;
      else if (net.address.startsWith('10.')) score += 10;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(net.address)) score += 2;
      candidates.push({ address: net.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || 'localhost';
}

// ----------------------------------------------------
// 1. STREAM ENDPOINT (Proxy stream for local playback)
// ----------------------------------------------------
const TRACK_ID_RE = /^(sc_\d+|[a-zA-Z0-9_-]{6,20})$/;

let scClientIdCache = { id: null, expiresAt: 0 };

async function getSoundCloudClientId(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && scClientIdCache.id && scClientIdCache.expiresAt > now) {
    return scClientIdCache.id;
  }
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
  const homeRes = await fetch('https://soundcloud.com', {
    headers: { 'User-Agent': ua },
    signal: AbortSignal.timeout(8000)
  });
  if (!homeRes.ok) throw new Error('Failed to load SoundCloud homepage');
  const html = await homeRes.text();
  const scriptMatches = [...html.matchAll(/src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"/g)].map(m => m[1]);
  // Check last few bundle scripts in parallel where client_id is usually defined
  const candidates = scriptMatches.slice(-4).reverse();
  try {
    const foundId = await Promise.any(candidates.map(async (scriptUrl) => {
      const jsRes = await fetch(scriptUrl, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(4000) });
      if (!jsRes.ok) throw new Error(`HTTP ${jsRes.status}`);
      const jsText = await jsRes.text();
      const match = jsText.match(/client_id\s*:\s*"([a-zA-Z0-9]{20,40})"/) || jsText.match(/client_id=([a-zA-Z0-9]{20,40})/);
      if (!match || !match[1]) throw new Error('No client_id');
      return match[1];
    }));
    scClientIdCache = { id: foundId, expiresAt: now + (6 * 60 * 60 * 1000) };
    return foundId;
  } catch {}
  throw new Error('Could not extract SoundCloud client_id');
}

async function resolveSoundCloudStreamInfo(scId, forceRefresh = false, allowSnipped = true) {
  const now = Date.now();
  let cached = !forceRefresh ? streamUrlCache.get(scId) : null;
  if (cached && cached.expiresAt >= now) return cached;

  const numericId = scId.replace(/^sc_/, '');
  let clientId = await getSoundCloudClientId(forceRefresh);
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

  let trackRes = await fetch(`https://api-v2.soundcloud.com/tracks/${numericId}?client_id=${clientId}`, {
    headers: { 'User-Agent': ua },
    signal: AbortSignal.timeout(8000)
  });
  if ((trackRes.status === 401 || trackRes.status === 403) && !forceRefresh) {
    clientId = await getSoundCloudClientId(true);
    trackRes = await fetch(`https://api-v2.soundcloud.com/tracks/${numericId}?client_id=${clientId}`, {
      headers: { 'User-Agent': ua },
      signal: AbortSignal.timeout(8000)
    });
  }
  if (!trackRes.ok) return null;
  const track = await trackRes.json();
  const transcodings = track?.media?.transcodings || [];
  const progressive = transcodings.find(t => t?.format?.protocol === 'progressive' && t.url && !t.snipped)
    || (allowSnipped ? transcodings.find(t => t?.format?.protocol === 'progressive' && t.url) : null);
  // Cocokkan tipe persis: 'audio/mpegurl' bukan MP3, walaupun mengandung kata 'mpeg'
  const hls = (type) => transcodings.find(t => t?.format?.protocol === 'hls' && (t?.format?.mime_type || '').split(';')[0] === type && t.url && !t.snipped);
  const candidates = [...new Set([
    progressive, hls('audio/mpeg'), hls('audio/mp4'),
    ...transcodings.filter(t => t?.url && !t.snipped && !/encrypted/.test(t?.format?.protocol || '')),
    ...(allowSnipped ? transcodings.filter(t => t?.url && t.snipped) : []),
  ].filter(Boolean))];

  // Coba satu per satu: sebagian format di daftar SoundCloud sudah mati (404)
  let chosen = null;
  let streamMeta = null;
  const authParam = track.track_authorization ? `&track_authorization=${encodeURIComponent(track.track_authorization)}` : '';
  for (const candidate of candidates) {
    const sep = candidate.url.includes('?') ? '&' : '?';
    const metaRes = await fetch(`${candidate.url}${sep}client_id=${clientId}${authParam}`, {
      headers: { 'User-Agent': ua },
      signal: AbortSignal.timeout(8000)
    }).catch(() => null);
    const meta = metaRes?.ok ? await metaRes.json().catch(() => null) : null;
    if (meta?.url) {
      chosen = candidate;
      streamMeta = meta;
      break;
    }
  }
  if (!chosen) return null;

  const rawMime = chosen.format?.mime_type?.split(';')[0] || 'audio/mpeg';
  const isHls = chosen.format?.protocol === 'hls' || /\.m3u8(\?|$)/i.test(streamMeta.url);

  cached = {
    url: streamMeta.url,
    mimeType: rawMime === 'audio/mpegurl' ? 'audio/mp4' : rawMime,
    contentLength: null,
    isHls,
    fromCdn: !isHls,
    expiresAt: now + (20 * 60 * 1000)
  };
  setBoundedCache(streamUrlCache, scId, cached, 500);
  return cached;
}

const hlsAudioCache = new Map(); // scId -> { buffer, mimeType, expiresAt }
const hlsInFlight = new Map(); // scId -> Promise
const MAX_HLS_SEGMENTS = 1200;
const MAX_HLS_BYTES = 24 * 1024 * 1024;
const MAX_HLS_CACHE_BYTES = IS_EMBEDDED ? 4 * 1024 * 1024 : 16 * 1024 * 1024;

async function fetchHlsBuffer(scId, m3u8Url, mimeType) {
  const now = Date.now();
  const cachedBuf = hlsAudioCache.get(scId);
  if (cachedBuf && cachedBuf.expiresAt > now) {
    return cachedBuf;
  }
  if (hlsInFlight.has(scId)) {
    return hlsInFlight.get(scId);
  }

  const job = (async () => {
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
    const plRes = await fetch(m3u8Url, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(5000) });
    if (!plRes.ok) return null;

    const m3u8Text = await plRes.text();
    const segments = [];
    for (const rawLine of m3u8Text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('#EXT-X-MAP:')) {
        const m = line.match(/URI="([^"]+)"/);
        if (m && m[1]) segments.push(new URL(m[1], m3u8Url).toString());
      } else if (!line.startsWith('#')) {
        segments.push(new URL(line, m3u8Url).toString());
      }
    }
    if (segments.length === 0 || segments.length > MAX_HLS_SEGMENTS) return null;

    const fetchSeg = async (segUrl) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch(segUrl, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(3500) });
          if (!r.ok) continue;
          return Buffer.from(await r.arrayBuffer());
        } catch {}
      }
      return Buffer.alloc(0);
    };

    // Fast DRM check on init segment (segments[0]) before downloading remaining segments
    const chunks = new Array(segments.length);
    const firstBuf = await fetchSeg(segments[0]);
    if (firstBuf.length === 0) return null;
    const headLatin = firstBuf.subarray(0, 1400).toString('latin1');
    if (headLatin.includes('enca') || headLatin.includes('cbcs') || headLatin.includes('pssh')) {
      return null;
    }
    chunks[0] = firstBuf;
    let totalBytes = firstBuf.length;

    const BATCH = 24;
    for (let i = 1; i < segments.length; i += BATCH) {
      const slice = segments.slice(i, i + BATCH);
      const results = await Promise.all(slice.map(fetchSeg));
      for (let j = 0; j < results.length; j++) {
        chunks[i + j] = results[j];
        totalBytes += results[j].length;
      }
      if (totalBytes > MAX_HLS_BYTES) return null;
    }

    const fullBuffer = Buffer.concat(chunks);
    if (fullBuffer.length === 0) return null;

    // Sniff actual container bytes so MP3 streams are never mislabeled as audio/mp4
    let detectedMime = mimeType || 'audio/mp4';
    if (fullBuffer.length >= 8 && fullBuffer.subarray(4, 8).toString('ascii') === 'ftyp') {
      detectedMime = 'audio/mp4';
    } else if (
      (fullBuffer.length >= 3 && fullBuffer.subarray(0, 3).toString('ascii') === 'ID3') ||
      (fullBuffer.length >= 2 && fullBuffer[0] === 0xFF && (fullBuffer[1] & 0xE0) === 0xE0) ||
      fullBuffer.subarray(0, 128).toString('latin1').includes('Info')
    ) {
      detectedMime = 'audio/mpeg';
    }

    let cachedBytes = fullBuffer.length;
    for (const item of hlsAudioCache.values()) cachedBytes += item.buffer.length;
    for (const [oldKey, item] of hlsAudioCache) {
      if (hlsAudioCache.size < 2 && cachedBytes <= MAX_HLS_CACHE_BYTES) break;
      hlsAudioCache.delete(oldKey);
      cachedBytes -= item.buffer.length;
    }
    const entry = { buffer: fullBuffer, mimeType: detectedMime, expiresAt: Date.now() + (8 * 60 * 1000) };
    hlsAudioCache.set(scId, entry);
    return entry;
  })().finally(() => {
    hlsInFlight.delete(scId);
  });

  hlsInFlight.set(scId, job);
  return job;
}

async function streamHlsToResponse(scId, m3u8Url, mimeType, req, res, isDownload = false, filename = '') {
  const entry = await fetchHlsBuffer(scId, m3u8Url, mimeType);
  if (!entry) {
    if (!res.headersSent) res.status(502).json({ error: 'Upstream HLS audio failed' });
    return;
  }

  const total = entry.buffer.length;
  res.setHeader('Content-Type', entry.mimeType);
  res.setHeader('Accept-Ranges', 'bytes');

  if (isDownload && filename) {
    const ext = entry.mimeType.includes('mpeg') ? 'mp3' : 'm4a';
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.${ext}"`);
    res.setHeader('Content-Length', total);
    return res.status(200).send(entry.buffer);
  }

  res.setHeader('Cache-Control', 'public, max-age=1800');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  const range = req.headers.range;
  if (range) {
    const m = range.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      const start = m[1] ? parseInt(m[1], 10) : 0;
      const maxVercelChunk = process.env.VERCEL === '1' ? 2 * 1024 * 1024 : total;
      const rawEnd = m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
      const end = m[2] ? rawEnd : Math.min(rawEnd, start + maxVercelChunk - 1);
      if (start >= total || start > end) {
        res.setHeader('Content-Range', `bytes */${total}`);
        return res.status(416).end();
      }
      const chunk = entry.buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', chunk.length);
      return res.send(chunk);
    }
  }

  res.status(200);
  res.setHeader('Content-Length', total);
  return res.send(entry.buffer);
}

// Server Piped dikelola pihak lain, jadi alamat yang mereka kirim tidak dipercaya begitu saja
function isTrustedAudioUrl(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:'
      && /(^|\.)(googlevideo\.com|kavin\.rocks|adminforge\.de|private\.coffee)$/i.test(u.hostname);
  } catch {
    return false;
  }
}

async function resolveViaPiped(videoId) {
  const pipedHosts = [
    'https://pipedapi.kavin.rocks',
    'https://pipedapi.adminforge.de',
    'https://api.piped.private.coffee',
  ];
  try {
    return await Promise.any(pipedHosts.map(async (host) => {
      const r = await fetch(`${host}/streams/${encodeURIComponent(videoId)}`, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(2500),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      const streams = (Array.isArray(d.audioStreams) ? d.audioStreams : [])
        .filter(s => s && isTrustedAudioUrl(s.url));
      streams.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      const pick = streams.find(s => (s.mimeType || '').includes('mp4') && s.url) || streams.find(s => s.url);
      if (!pick?.url) throw new Error('No audio stream');
      return {
        url: pick.url,
        mimeType: /^audio\/[\w.+-]+$/.test(String(pick.mimeType).split(';')[0]) ? pick.mimeType.split(';')[0] : 'audio/mp4',
        contentLength: pick.contentLength || null,
        bitrate: pick.bitrate || null,
        fromCdn: true,
        expiresAt: Date.now() + (2 * 60 * 60 * 1000),
      };
    }));
  } catch {
    return null;
  }
}

function cleanMusicQuery(raw = '') {
  return String(raw)
    .replace(/\[[^\]]*\]|\([^\)]*\)|「[^」]*」|『[^』]*』/g, ' ')
    .replace(/\b(official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics|visualizer|original\s*ver\.?|mv|hd|4k|audio)\b/gi, ' ')
    .replace(/\s*-\s*topic\b/gi, '')
    .replace(/\|.*$/, '')
    .replace(/\s+from\s+.*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function resolveViaSoundCloudFallback(videoId, hint = {}) {
  try {
    let rawTitle = hint.title || '';
    let rawArtist = hint.artist || '';
    if (!rawTitle && !rawArtist) {
      const oe = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`, {
        signal: AbortSignal.timeout(3000),
      });
      if (oe.ok) {
        const meta = await oe.json();
        rawTitle = meta.title || '';
        rawArtist = meta.author_name || '';
      }
    }

    const cleanArtist = cleanMusicQuery(rawArtist).replace(/\b(vevo|official)\b/gi, '').trim();
    let cleanTitle = cleanMusicQuery(rawTitle);
    // If rawTitle is "Artist - Track", strip the artist prefix instead of stripping the track name!
    const dashParts = cleanTitle.split(/\s+[-–—]\s+/);
    if (dashParts.length >= 2 && cleanArtist && normStr(dashParts[0]).includes(normStr(cleanArtist).split(' ')[0])) {
      cleanTitle = dashParts.slice(1).join(' ').trim();
    }
    const coreTitle = cleanTitle.replace(/\s*[-–—]\s*.*$/, '').trim() || cleanTitle;

    const candidates = [
      `${cleanArtist} ${cleanTitle}`.trim(),
      `${cleanArtist} ${coreTitle}`.trim(),
      cleanTitle,
      coreTitle,
    ].filter((q, idx, arr) => q.length >= 2 && arr.indexOf(q) === idx);

    let scHits = [];
    for (const q of candidates) {
      scHits = await searchSoundCloud(q);
      if (scHits.length) break;
    }
    if (!scHits.length) return null;

    const normalHits = scHits.filter(h => !h.durationSec || (h.durationSec > 45 && h.durationSec <= 900));
    const basePool = normalHits.length ? normalHits : scHits;
    const reqLower = `${rawTitle} ${rawArtist}`.toLowerCase();
    const targetDur = Number(hint.durationSec) || 0;
    const variantRe = /\b(remix|remixed|rmx|dj|mashup|bootleg|flip|vip|rework|cover|slowed|reverb|sped\s*up|speed\s*up|sped|slow|pitch(?:ed)?|nightcore|instrumental|karaoke|8d|bass\s*boost(?:ed)?|hardstyle|phonk|live|acoustic|edit|mix|reprod|prod|tiktok|version|ver|club|extended|radio|dub|lofi|lo-fi|synth|guitar|piano|8\s*bit|orchestra|trap|drill|house|techno|amapiano|jersey|brazilian|afro|tribute|acapella|ringtone|loop|jedag|jedug|koplo|funkot|breakbeat|horeg|parody|remake)\b/i;
    const wantVariant = variantRe.test(reqLower);
    const artistTokens = cleanArtist.toLowerCase().split(/\s+/).filter(w => w.length >= 2);
    const artistSet = new Set(artistTokens);
    const rawTitleTokens = cleanTitle.toLowerCase().split(/\s+/).filter(w => w.length >= 3);
    const nonArtistTitleTokens = rawTitleTokens.filter(w => !artistSet.has(w));
    const titleTokens = nonArtistTitleTokens.length ? nonArtistTitleTokens : rawTitleTokens;

    const scoredHits = basePool
      .map(hit => {
        const ht = `${hit.title || ''} ${hit.artist || ''}`.toLowerCase();
        const tagMeta = `${ht} ${hit._scTags || ''}`.toLowerCase();
        const titleOnly = (hit.title || '').toLowerCase();
        const isVariant = variantRe.test(tagMeta);
        let score = 0;
        let titleMatches = 0;
        for (const tok of titleTokens) {
          if (titleOnly.includes(tok)) {
            titleMatches++;
            score += 3;
          } else if (ht.includes(tok)) {
            titleMatches++;
            score += 1;
          }
        }
        const artistMatch = artistTokens.length > 0 && artistTokens.some(at => ht.includes(at));
        if (artistMatch) score += 3;
        if (targetDur > 45 && hit.durationSec > 0) {
          const dDiff = Math.abs(hit.durationSec - targetDur);
          if (dDiff <= 6) score += 4;
          else if (dDiff > 20) score -= 8;
        }
        return { hit, score, titleMatches, isVariant, artistMatch, durOk: !(targetDur > 45 && hit.durationSec > 0 && Math.abs(hit.durationSec - targetDur) > 25) };
      })
      .filter(x => {
        // Never substitute a remix/cover/slowed/DJ edit or wildly mismatched duration when original was requested
        if (!wantVariant && x.isVariant) return false;
        if (!x.durOk) return false;
        if (artistTokens.length > 0 && !x.artistMatch && x.titleMatches < titleTokens.length) return false;
        if (titleTokens.length === 0) return x.score > 0;
        const minRequired = titleTokens.length <= 2 ? titleTokens.length : Math.max(2, Math.ceil(titleTokens.length * 0.65));
        return x.titleMatches >= minRequired && x.score >= 3;
      })
      .sort((a, b) => b.score - a.score)
      .map(x => x.hit);

    if (!scoredHits.length) return null;
    for (const hit of scoredHits.slice(0, 4)) {
      const resolved = await resolveSoundCloudStreamInfo(hit.id, false, false);
      if (!resolved) continue;
      if (resolved.isHls) {
        const entry = await fetchHlsBuffer(videoId, resolved.url, resolved.mimeType);
        if (!entry) continue;
      }
      return resolved;
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveViaYtdl(videoId, quality = 'standard', timeoutMs = 6000) {
  let timer;
  try {
    const info = await Promise.race([
      ytdlClient.getInfo(videoId),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('ytdl timeout')), timeoutMs);
      }),
    ]);
    const audioOnly = info.formats.filter(f => f.hasAudio && !f.hasVideo && f.url);
    audioOnly.sort((a, b) => (b.audioBitrate || 0) - (a.audioBitrate || 0));

    let format = quality === 'lossless'
      ? audioOnly[0]
      : (info.formats.find(f => f.itag === 140 && f.url) || audioOnly[0]);
    if (!format) {
      format = info.formats.find(f => f.hasAudio && f.url);
    }
    if (format && format.url) {
      if (process.env.VERCEL === '1') {
        try {
          const probe = await fetch(format.url, {
            headers: {
              'Range': 'bytes=0-255',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
            },
            signal: AbortSignal.timeout(2000)
          });
          if (!probe.ok && probe.status !== 206) {
            return null;
          }
        } catch {
          return null;
        }
      }
      return {
        url: format.url,
        mimeType: format.mimeType?.split(';')[0] || 'audio/mp4',
        contentLength: format.contentLength,
        bitrate: format.audioBitrate || null,
        expiresAt: Date.now() + (3 * 60 * 60 * 1000)
      };
    }
  } catch (err) {
    console.warn(`ytdl failed for [${videoId}]:`, err.message);
  } finally {
    clearTimeout(timer);
  }
  return null;
}

function firstTruthy(promises) {
  return Promise.any(promises.map(p => p.then(v => {
    if (!v) throw new Error('empty');
    return v;
  }))).catch(() => null);
}

// Lagu SoundCloud yang tidak bisa dialirkan (DRM/hilang) diganti versi YouTube Music,
// supaya audio tetap lewat server (visualizer, EQ, dan bass boost tetap jalan)
const scToYouTube = new Map(); // scId -> videoId

async function resolveSoundCloudPlayable(scId, forceRefresh, quality, hint) {
  if (!scToYouTube.has(scId)) {
    try {
      const info = await resolveSoundCloudStreamInfo(scId, forceRefresh);
      if (info && (!info.isHls || await fetchHlsBuffer(scId, info.url, info.mimeType))) return info;
    } catch (err) {
      console.warn(`SoundCloud failed for [${scId}]:`, err.message);
    }
    streamUrlCache.delete(scId);
  }

  let videoId = scToYouTube.get(scId);
  if (!videoId) {
    const title = normStr(hint.title || '');
    if (!title) return null;
    const varRe = /\b(remix|remixed|rmx|dj|mashup|bootleg|cover|slowed|reverb|sped\s*up|speed\s*up|nightcore|instrumental|karaoke|8d|live|acoustic)\b/i;
    const wantVar = varRe.test(hint.title || '');
    const hits = await searchYouTubeMusic(`${hint.title} ${hint.artist || ''}`.trim()).catch(() => []);
    const match = (hits || []).find((h) => h?.id && !h.id.startsWith('sc_') && wordOverlapRatio(title, normStr(h.title)) >= 0.5 && (wantVar || !varRe.test(h.title || '')));
    if (!match) return null;
    videoId = match.id;
    setBoundedCache(scToYouTube, scId, videoId, 500);
  }
  return resolveAudioStreamInfo(videoId, forceRefresh, quality, hint);
}

async function resolveAudioStreamInfo(videoId, forceRefresh = false, quality = 'standard', hint = {}) {
  if (typeof videoId === 'string' && videoId.startsWith('sc_')) {
    return resolveSoundCloudPlayable(videoId, forceRefresh, quality, hint);
  }
  const cacheKey = `${videoId}:${quality}`;
  const now = Date.now();
  let cached = !forceRefresh ? streamUrlCache.get(cacheKey) : null;
  if (cached && cached.expiresAt >= now) return cached;

  if (process.env.VERCEL === '1') {
    // Prefer genuine YouTube/Piped audio first so SoundCloud never hijacks studio tracks;
    // only fall back to SoundCloud if both YouTube and Piped fail.
    cached = await firstTruthy([
      resolveViaYtdl(videoId, quality, 4500),
      resolveViaPiped(videoId),
    ]);
    if (!cached) {
      cached = await resolveViaSoundCloudFallback(videoId, hint);
    }
  } else {
    cached = await resolveViaYtdl(videoId, quality, 6000);
    if (!cached) {
      cached = await firstTruthy([
        resolveViaPiped(videoId),
        resolveViaSoundCloudFallback(videoId, hint),
      ]);
    }
  }

  if (cached) {
    setBoundedCache(streamUrlCache, cacheKey, cached, 500);
  }
  return cached;
}

// Batas waktu hanya sampai header diterima; isi audio boleh mengalir selama apa pun
async function fetchWithHeaderTimeout(url, options, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('upstream header timeout')), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

app.get('/api/stream', async (req, res) => {
  const videoId = req.query.id;
  const quality = req.query.quality === 'lossless' ? 'lossless' : 'standard';
  const hint = {
    title: typeof req.query.title === 'string' ? req.query.title.slice(0, 120) : '',
    artist: typeof req.query.artist === 'string' ? req.query.artist.slice(0, 120) : '',
    durationSec: Number(req.query.dur) || 0,
  };
  if (!videoId || typeof videoId !== 'string' || !TRACK_ID_RE.test(videoId)) {
    return res.status(400).json({ error: 'Missing or invalid video ID' });
  }

  // CORS headers for media playback (always * so cached/APK cross-origin streams never fail CORS)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

  try {
    const forceRefresh = req.query.refresh === '1';
    const isPrefetch = req.query.prefetch === '1';
    let cached = await resolveAudioStreamInfo(videoId, forceRefresh, quality, hint);
    if (isPrefetch) {
      return res.status(cached ? 204 : 404).end();
    }
    if (!cached) {
      return res.status(404).json({ error: 'Audio stream format not available' });
    }

    if (cached.isHls) {
      const hlsEntry = await fetchHlsBuffer(videoId, cached.url, cached.mimeType);
      if (hlsEntry) {
        return await streamHlsToResponse(videoId, cached.url, cached.mimeType, req, res, false);
      }
      // HLS failed (e.g. DRM-encrypted segments) — fall back to ytdl/Piped before returning 502
      streamUrlCache.delete(`${videoId}:${quality}`);
      const alt = await firstTruthy([
        resolveViaYtdl(videoId, quality, 2500),
        resolveViaPiped(videoId),
      ]);
      if (!alt) {
        return res.status(502).json({ error: 'Upstream HLS audio failed' });
      }
      cached = alt;
      if (cached.isHls) {
        return await streamHlsToResponse(videoId, cached.url, cached.mimeType, req, res, false);
      }
    }

    // Stream proxy with chunked Range support (prevents GoogleVideo/CDN premature mid-song disconnects)
    const rangeHeader = req.headers.range;
    const fetchHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
    };
    const CHUNK_SIZE = 1024 * 1024; // 1 MB per range chunk
    if (rangeHeader) {
      const rm = rangeHeader.match(/bytes=(\d+)-(\d*)/);
      if (rm && !rm[2]) {
        const start = parseInt(rm[1], 10);
        const knownTotal = Number(cached.contentLength) || 0;
        const end = knownTotal > 0 ? Math.min(start + CHUNK_SIZE - 1, knownTotal - 1) : (start + CHUNK_SIZE - 1);
        if (end >= start) {
          fetchHeaders['Range'] = `bytes=${start}-${end}`;
        } else {
          fetchHeaders['Range'] = rangeHeader;
        }
      } else {
        fetchHeaders['Range'] = rangeHeader;
      }
    }

    let streamResponse = await fetchWithHeaderTimeout(cached.url, {
      headers: fetchHeaders,
    }, 8000);

    // If cached URL expired or blocked (e.g. 403 from Vercel IP), fall back to SoundCloud
    if (!streamResponse.ok && streamResponse.status !== 206) {
      streamUrlCache.delete(`${videoId}:${quality}`);
      let scFallback = await resolveViaSoundCloudFallback(videoId, hint);
      if (scFallback) {
        if (scFallback.isHls) {
          return await streamHlsToResponse(videoId, scFallback.url, scFallback.mimeType, req, res, false);
        }
        cached = scFallback;
        streamResponse = await fetchWithHeaderTimeout(cached.url, {
          headers: fetchHeaders,
        }, 8000);
      }
    }

    if (!streamResponse.ok && streamResponse.status !== 206) {
      return res.status(502).json({ error: 'Upstream stream request failed' });
    }

    res.status(streamResponse.status);
    res.setHeader('Content-Type', cached.mimeType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    if (streamResponse.headers.has('content-range')) {
      res.setHeader('Content-Range', streamResponse.headers.get('content-range'));
    }
    if (streamResponse.headers.has('content-length')) {
      res.setHeader('Content-Length', streamResponse.headers.get('content-length'));
    } else if (!rangeHeader && cached.contentLength) {
      res.setHeader('Content-Length', cached.contentLength);
    }

    const nodeStream = Readable.fromWeb(streamResponse.body);
    nodeStream.on('error', (err) => {
      if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
        console.error(`Stream pipe error for [${videoId}]:`, err.message);
      }
      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.end();
      }
    });
    req.on('close', () => {
      if (!nodeStream.destroyed) nodeStream.destroy();
    });
    nodeStream.pipe(res);
  } catch (err) {
    console.error(`Stream error for [${videoId}]:`, err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process audio stream' });
    }
  }
});

// Download audio file (.m4a / .webm) for offline listening
app.get('/api/download', async (req, res) => {
  const videoId = req.query.id;
  const quality = req.query.quality === 'lossless' ? 'lossless' : 'standard';
  if (!videoId || typeof videoId !== 'string' || !TRACK_ID_RE.test(videoId)) {
    return res.status(400).json({ error: 'Missing or invalid video ID' });
  }
  const rawTitle = (req.query.title || 'Mirave Track').toString();
  const rawArtist = (req.query.artist || '').toString();
  const safeName = `${rawArtist ? rawArtist + ' - ' : ''}${rawTitle}`
    .replace(/[\r\n\x00-\x1f\x7f]/g, '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || `mirave-${videoId}`;

  try {
    let cached = await resolveAudioStreamInfo(videoId, false, quality);
    if (!cached) {
      return res.status(404).json({ error: 'Audio stream not available' });
    }
    if (cached.isHls) {
      return await streamHlsToResponse(videoId, cached.url, cached.mimeType, req, res, true, safeName);
    }
    const fetchHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
    };
    let streamResponse = await fetchWithHeaderTimeout(cached.url, { headers: fetchHeaders }, 8000);
    if (!streamResponse.ok) {
      cached = await resolveAudioStreamInfo(videoId, true, quality);
      if (!cached) return res.status(502).json({ error: 'Audio stream unavailable' });
      streamResponse = await fetchWithHeaderTimeout(cached.url, { headers: fetchHeaders }, 8000);
    }
    if (!streamResponse.ok) {
      return res.status(502).json({ error: 'Failed to fetch audio for download' });
    }
    const ext = cached.mimeType.includes('mpeg') ? 'mp3' : (cached.mimeType.includes('webm') ? 'webm' : 'm4a');
    res.setHeader('Content-Type', cached.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.${ext}"`);
    if (streamResponse.headers.has('content-length')) {
      res.setHeader('Content-Length', streamResponse.headers.get('content-length'));
    }
    const nodeStream = Readable.fromWeb(streamResponse.body);
    nodeStream.on('error', (err) => {
      if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
        console.error(`Download pipe error for [${videoId}]:`, err.message);
      }
      if (!res.headersSent) res.status(502).end();
      else res.end();
    });
    req.on('close', () => {
      if (!nodeStream.destroyed) nodeStream.destroy();
    });
    nodeStream.pipe(res);
  } catch (err) {
    console.error(`Download error for [${videoId}]:`, err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Download failed' });
    }
  }
});

// Artist detail & top tracks endpoint
app.get('/api/artist', async (req, res) => {
  const artistName = (req.query.name || '').toString().trim();
  if (!artistName || artistName.length > 120) {
    return res.status(400).json({ error: 'Nama artis tidak valid' });
  }
  try {
    const primaryArtist = artistName.split(/\s*(?:,|&|feat\.?|ft\.?|x)\s*/i)[0].trim() || artistName;
    let rawHits = await searchYouTubeMusic(artistName, artistName);
    if (rawHits.length === 0 && primaryArtist !== artistName) {
      rawHits = await searchYouTubeMusic(primaryArtist, primaryArtist);
    }
    const normQuery = primaryArtist.toLowerCase().replace(/[^a-z0-9]/g, '');
    let tracks = rawHits.filter(isCleanSingleTrack);
    if (tracks.length < 4 && rawHits.length > 0) {
      tracks = rawHits;
    }
    if (tracks.length < 5) {
      const scTracks = await searchSoundCloud(primaryArtist, 15);
      tracks = [...tracks, ...scTracks];
    }
    // Prioritize tracks whose artist matches the requested artist
    tracks.sort((a, b) => {
      const aNorm = (a.artist || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const bNorm = (b.artist || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const aMatch = aNorm.includes(normQuery) || normQuery.includes(aNorm) ? 1 : 0;
      const bMatch = bNorm.includes(normQuery) || normQuery.includes(bNorm) ? 1 : 0;
      return bMatch - aMatch;
    });
    const unique = [];
    const seen = new Set();
    for (const t of tracks) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        unique.push(t);
      }
    }
    res.json({
      artist: artistName,
      thumbnail: unique[0]?.thumbnail || '',
      tracks: unique.slice(0, 20)
    });
  } catch (err) {
    console.error('Artist endpoint error:', err.message);
    res.status(500).json({ error: 'Gagal memuat lagu artis' });
  }
});

// ----------------------------------------------------
// 2. SEARCH ENDPOINT (YouTube Music & Standard YouTube)
// ----------------------------------------------------
app.get('/api/search', async (req, res) => {
  const query = req.query.q;
  const engine = req.query.engine || 'ytmusic'; // 'ytmusic' or 'youtube'

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.json({ songs: [] });
  }

  const cacheKey = `${engine}:${query.trim().toLowerCase()}`;
  const now = Date.now();
  if (searchCache.has(cacheKey)) {
    const cached = searchCache.get(cacheKey);
    if (cached.expiresAt > now) {
      return res.json({ songs: cached.data });
    }
  }

  try {
    let songs = [];

    if (engine === 'soundcloud') {
      songs = (await searchSoundCloud(query.trim(), 25)).map(({ _scTags, ...rest }) => rest);
    } else if (engine === 'ytmusic') {
      songs = await searchYouTubeMusic(query.trim(), query.trim());
      // If YouTube Music returned fewer than 5 songs, supplement with clean music from yt-search
      if (songs.length < 5) {
        const fallback = (await searchYouTubeStandard(query.trim() + ' audio', 20))
          .filter(s => isMusicContent(s, { query: query.trim() }));
        const existingIds = new Set(songs.map(s => s.id));
        for (const f of fallback) {
          if (!existingIds.has(f.id)) {
            songs.push(f);
            existingIds.add(f.id);
          }
        }
      }
    } else {
      const raw = await searchYouTubeStandard(query.trim(), 30);
      songs = raw.filter(s => isMusicContent(s, { query: query.trim() }));
      if (songs.length === 0) {
        songs = await searchYouTubeMusic(query.trim(), query.trim());
      }
      if (songs.length < 5) {
        const scFallback = (await searchSoundCloud(query.trim(), 15)).map(({ _scTags, ...rest }) => rest);
        const existingIds = new Set(songs.map(s => s.id));
        for (const f of scFallback) {
          if (!existingIds.has(f.id)) {
            songs.push(f);
            existingIds.add(f.id);
          }
        }
      }
    }

    // Demote remixes/edits/covers below originals unless user explicitly searched for them
    const searchEditRe = /\b(remix|remixed|rmx|dj|mashup|bootleg|slowed|reverb|sped\s*up|speed\s*up|nightcore|remake|instrumental|karaoke|8d|cover|live|acoustic|edit|mix|tiktok|club|phonk|hardstyle|koplo|jedag|jedug|funkot|breakbeat|horeg|lofi|lo-fi)\b/i;
    if (songs.length > 1 && !searchEditRe.test(query)) {
      const orig = [];
      const variants = [];
      for (const s of songs) {
        if (searchEditRe.test(`${s.title || ''} ${s.artist || ''}`)) variants.push(s);
        else orig.push(s);
      }
      songs = [...orig, ...variants];
    }

    if (songs && songs.length > 0) {
      setBoundedCache(searchCache, cacheKey, {
        data: songs,
        expiresAt: now + (15 * 60 * 1000) // 15 min cache
      }, 60);
    }

    res.json({ songs });
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: 'Failed to search' });
  }
});

// YouTube Music Search Parser
async function searchYouTubeMusic(query, userQuery = '') {
  try {
    const res = await fetch('https://music.youtube.com/youtubei/v1/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'X-YouTube-Client-Name': '67',
        'X-YouTube-Client-Version': '1.20240101.01.00',
        'Origin': 'https://music.youtube.com'
      },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20240101.01.00', hl: 'en', gl: 'US' } },
        query: query
      })
    });

    if (!res.ok) return [];
    const data = await res.json();
    const sections = data?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents || [];
    const songs = [];
    const seen = new Set();

    for (const section of sections) {
      const cardShelf = section.musicCardShelfRenderer;
      const shelf = cardShelf || section.musicShelfRenderer || section.itemSectionRenderer;
      if (!shelf || !shelf.contents) continue;

      // Skip podcast / episode shelves
      const shelfTitle = (shelf.title?.runs?.[0]?.text || '').toLowerCase();
      if (/\b(podcast|episodes?|audiobooks?|shows?)\b/.test(shelfTitle)) continue;

      const shelfArtist = cardShelf?.title?.runs?.[0]?.text;

      for (const item of shelf.contents) {
        const r = item.musicResponsiveListItemRenderer;
        if (!r) continue;

        const col0 = r.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0];
        const title = col0?.text;
        const videoId = r.playlistItemData?.videoId || col0?.navigationEndpoint?.watchEndpoint?.videoId;

        if (!videoId || !title || seen.has(videoId)) continue;
        seen.add(videoId);

        const col1Runs = r.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
        const rawTypes = col1Runs.map(x => (x.text || '').trim().toLowerCase());
        // Reject non-music types (podcasts, episodes, audiobooks)
        if (rawTypes.some(t => t === 'episode' || t === 'podcast' || t === 'audiobook')) continue;

        const typeKeywords = ['song', 'video', 'album', 'single', 'ep', 'artist', 'track'];
        
        const validRuns = col1Runs
          .map(x => x.text?.trim())
          .filter(t => t && t !== '•' && !/^\d{1,2}:\d{2}(:\d{2})?$/.test(t) && !typeKeywords.includes(t.toLowerCase()));

        const artist = validRuns[0] || shelfArtist || 'Unknown Artist';

        // Extract duration
        const allRuns = (r.flexColumns || []).flatMap(c => c.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []);
        const durRun = allRuns.find(x => /^\d{1,2}:\d{2}(:\d{2})?$/.test(x.text?.trim()));
        const duration = durRun?.text?.trim() || '';

        // High quality thumbnail URL
        const thumbUrls = r.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
        const bestThumb = thumbUrls.length > 0 
          ? thumbUrls[thumbUrls.length - 1].url 
          : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

        const candidate = {
          id: videoId,
          title: cleanTitle(title),
          artist: artist,
          duration: duration.includes(':') ? duration : '',
          durationSec: parseDuration(duration),
          thumbnail: bestThumb,
          engine: 'ytmusic',
          _isSongType: rawTypes.includes('song') || shelfTitle === 'songs' || Boolean(cardShelf),
        };

        if (isMusicContent(candidate, { query: userQuery || query })) {
          songs.push(candidate);
        }
      }
    }

    const editRe = /\b(remix|remixed|rmx|dj|mashup|bootleg|slowed|reverb|sped\s*up|speed\s*up|nightcore|remake|instrumental|karaoke|8d|cover|live|acoustic|edit|mix|tiktok|club|version|ver\.?|deep\s*house|house|techno|phonk|hardstyle|amapiano|lofi|lo-fi|piano|guitar|but\s+the\s+intro|intro\s+is|fan\s*edit|aura\s*farming)\b/i;
    const wantEdit = editRe.test(userQuery || query || '');
    const qWords = normStr(userQuery || query || '').split(' ').filter(w => w.length >= 2);
    const qCompact = qWords.join('');

    if (songs.length > 1) {
      // Keep YT Music order, but prioritize tracks whose title matches the searched song name (e.g. "Ultraviolence" over album track "Florida Kilos") and demote edits/remixes
      const tierOf = (s) => {
        if (!wantEdit && editRe.test(s.title || '')) return 2;
        const tNorm = normStr(s.title || '');
        const tCompact = tNorm.replace(/\s+/g, '');
        const titleHit = qWords.some(w => tNorm.includes(w) && !normStr(s.artist || '').includes(w))
          || (tCompact.length >= 5 && qCompact.includes(tCompact));
        return titleHit ? 0 : 1;
      };
      const t0 = [], t1 = [], t2 = [];
      for (const s of songs) {
        const tier = tierOf(s);
        if (tier === 0) t0.push(s);
        else if (tier === 1) t1.push(s);
        else t2.push(s);
      }
      return [...t0, ...t1, ...t2].map(({ _isSongType, ...rest }) => rest);
    }

    return songs.map(({ _isSongType, ...rest }) => rest);
  } catch (err) {
    console.error('YTMusic error:', err.message);
    return [];
  }
}

// SoundCloud Search Parser
function formatDurationSec(totalSec) {
  if (!totalSec || isNaN(totalSec) || totalSec <= 0) return '';
  const m = Math.floor(totalSec / 60);
  const s = Math.floor(totalSec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

async function searchSoundCloud(query, limit = 25) {
  try {
    const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
    let clientId = await getSoundCloudClientId();
    const buildUrl = (cid) =>
      `https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(query)}&client_id=${cid}&limit=${limit}`;

    let res = await fetch(buildUrl(clientId), {
      headers: { 'User-Agent': ua },
      signal: AbortSignal.timeout(8000)
    });
    if (res.status === 401 || res.status === 403) {
      clientId = await getSoundCloudClientId(true);
      res = await fetch(buildUrl(clientId), {
        headers: { 'User-Agent': ua },
        signal: AbortSignal.timeout(8000)
      });
    }
    if (!res.ok) return [];
    const data = await res.json();
    const collection = Array.isArray(data?.collection) ? data.collection : [];

    return collection
      .filter(t => t && t.id && t.title && t.streamable !== false && t.policy !== 'BLOCK' && Array.isArray(t.media?.transcodings) && t.media.transcodings.length > 0)
      .map(t => {
        const durSec = Math.round((t.duration || 0) / 1000);
        const rawArt = t.artwork_url || t.user?.avatar_url || '';
        const thumb = rawArt
          ? (rawArt.includes('default_avatar') ? rawArt : rawArt.replace('-large.', '-t500x500.'))
          : '';
        return {
          id: `sc_${t.id}`,
          title: cleanTitle(t.title),
          artist: t.publisher_metadata?.artist || t.user?.username || 'SoundCloud',
          duration: formatDurationSec(durSec),
          durationSec: durSec,
          thumbnail: thumb,
          engine: 'soundcloud',
          _scTags: `${t.genre || ''} ${t.tag_list || ''}`.slice(0, 160)
        };
      });
  } catch (err) {
    console.error('SoundCloud search error:', err.message);
    return [];
  }
}

// Regular YouTube Search Parser
async function searchYouTubeStandard(query, limit = 25) {
  try {
    const res = await ytSearch(query);
    const videos = res.videos || [];
    return videos.slice(0, limit).map(v => ({
      id: v.videoId,
      title: cleanTitle(v.title),
      artist: v.author?.name || 'YouTube',
      duration: v.duration?.timestamp || '',
      durationSec: v.duration?.seconds || 0,
      thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
      views: v.views ? formatViews(v.views) : '',
      engine: 'youtube'
    }));
  } catch (err) {
    console.error('yt-search error:', err.message);
    return [];
  }
}

// ----------------------------------------------------
// 3. TRENDING / DISCOVERY ENDPOINT (Live Charts + Clean YTMusic)
// ----------------------------------------------------
const NON_MUSIC_RE = /\b(podcast|vlog|tutorial|cara\s+membuat|how\s+to|walkthrough|gameplay|let'?s\s*play|playthrough|unboxing|review\s+hp|review\s+film|reaction|reacts?\s+to|interview|wawancara|berita|breaking\s*news|full\s*movie|trailer|teaser|episode|eps\.?\s*\d+|ep\.?\s*\d+|part\s*\d+|mukbang|prank|challenge|stand\s*up\s*comedy|ceramah|kajian|pengajian|webinar|live\s*stream|livestream|highlights|behind\s*the\s*scenes|documentary|dokumentasi|q\s*&\s*a|#shorts|\bshorts\b|asmr|speedrun|gaming|guided\s*meditation|meditation|anti[- ]anxiety|relief\s*point|sleep\s*talk|hypnosis|affirmations?|yoga|workout\s*routine|motivasi|motivational)\b/i;
const SPAM_TRACK_RE = /\b(full album|compilation|nonstop|1\s*hour|2\s*hours|3\s*hours|10\s*hours|playlist|mixtape|karaoke|8d\s*audio|slowed\s*\+?\s*reverb|sped\s*up|nightcore|mashup|megamix)\b/i;
const NON_MUSIC_CHANNEL_RE = /\b(gaming|tv\s*official|news|podcast|channel\s*berita|kompas|detik|tribun|cnn|bbc|meditations?|motivational\s*doc|relaxation\s*channel)\b/i;

function isMusicContent(song, { query = '', strictSingle = false } = {}) {
  if (!song || !song.id || !song.title) return false;
  const title = song.title;
  const qLower = (query || '').toLowerCase();

  // Always block non-music videos (vlogs, podcasts, gaming, news, tutorials, etc.)
  if (NON_MUSIC_RE.test(title) && !NON_MUSIC_RE.test(qLower)) return false;
  if (song.artist && NON_MUSIC_CHANNEL_RE.test(song.artist) && !qLower.includes(song.artist.toLowerCase())) return false;

  // Duration guard: reject Shorts (<45s) and long non-music videos (>10 min for search, >8 min for strict radio/trending)
  const minDur = strictSingle ? 75 : 45;
  const maxDur = strictSingle ? 480 : 620;
  if (song.durationSec > 0 && (song.durationSec < minDur || song.durationSec > maxDur)) return false;

  // Strict single filter blocks slowed/reverb/karaoke/compilations unless user explicitly searched for them
  if (strictSingle) {
    if (SPAM_TRACK_RE.test(title)) return false;
  } else if (SPAM_TRACK_RE.test(title)) {
    const allowedByUser = (qLower.includes('slowed') || qLower.includes('karaoke') || qLower.includes('sped up') || qLower.includes('nightcore') || qLower.includes('remix') || qLower.includes('8d') || qLower.includes('playlist'));
    if (!allowedByUser) return false;
  }

  return true;
}

function isCleanSingleTrack(song) {
  return isMusicContent(song, { strictSingle: true });
}

function normalizeBaseTitle(title) {
  return (title || '')
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(official|music|video|lyric|lyrics|audio|mv|hd|4k|live|cover|slowed|reverb|sped\s*up|remix|version|ver\.|ft\.?|feat\.?)\b/gi, ' ')
    .replace(/[^a-z0-9\u00c0-\u024f]+/gi, ' ')
    .trim();
}

async function searchCleanMusic(query, limit = 12) {
  let songs = (await searchYouTubeMusic(query)).filter(isCleanSingleTrack);
  if (songs.length < Math.min(4, limit)) {
    const extra = (await searchYouTubeStandard(`${query} official audio`, limit + 6)).filter(isCleanSingleTrack);
    const seen = new Set(songs.map(s => s.id));
    for (const s of extra) {
      if (!seen.has(s.id)) {
        songs.push(s);
        seen.add(s.id);
      }
    }
  }
  return songs.slice(0, limit);
}

async function fetchLiveChartSection(country, count, fallbackQuery) {
  try {
    const rssRes = await fetch(`https://rss.applemarketingtools.com/api/v2/${country}/music/most-played/${count}/songs.json`, {
      signal: AbortSignal.timeout(3500)
    });
    if (rssRes.ok) {
      const rss = await rssRes.json();
      const entries = rss?.feed?.results || [];
      if (entries.length > 0) {
        const resolved = await Promise.all(
          entries.map(async (entry) => {
            const q = `${entry.artistName} ${entry.name}`;
            const hits = await searchYouTubeMusic(q);
            const varRe = /\b(remix|remixed|rmx|dj|mashup|bootleg|cover|slowed|reverb|sped\s*up|speed\s*up|nightcore|instrumental|karaoke|8d)\b/i;
            const entryIsVar = varRe.test(entry.name || '');
            const clean = hits.find(h => isCleanSingleTrack(h) && (entryIsVar || !varRe.test(h.title || '')))
              || hits.find(isCleanSingleTrack)
              || hits[0];
            if (!clean) return null;
            return {
              ...clean,
              title: entry.name || clean.title,
              artist: entry.artistName || clean.artist,
              thumbnail: entry.artworkUrl100 ? entry.artworkUrl100.replace('100x100bb', '512x512bb') : clean.thumbnail
            };
          })
        );
        const seen = new Set();
        const unique = resolved.filter(s => {
          if (!s || !s.id || seen.has(s.id)) return false;
          seen.add(s.id);
          return true;
        });
        if (unique.length >= 4) return unique;
      }
    }
  } catch {}
  return searchCleanMusic(fallbackQuery, count);
}

const GLOBAL_TRENDING_POOLS = {
  globalViral: [
    'Sabrina Carpenter Espresso',
    'Bruno Mars Lady Gaga Die With A Smile',
    'Billie Eilish Birds of a Feather',
    'The Weeknd Timeless'
  ],
  internationalMix: [
    'APT Rose Bruno Mars',
    'Fujii Kaze Shinunoga E-Wa',
    'NewJeans Super Shy',
    'Arctic Monkeys 505'
  ],
  indoHits: [
    'Hindia Evaluasi',
    'Bernadya Satu Bulan',
    'NIKI Lowkey',
    'Tulus Hati Hati di Jalan'
  ],
  chillLounge: [
    'Joji Slow Dancing in the Dark',
    'Daniel Caesar Best Part',
    'Keshi Limbo',
    'Clairo Sofia'
  ]
};

function pickPoolQuery(pool, seedOffset = 0) {
  const bucket = Math.floor(Date.now() / (5 * 60 * 1000)) + seedOffset;
  return pool[Math.abs(bucket) % pool.length];
}

app.get('/api/trending', async (req, res) => {
  const now = Date.now();
  const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
  if (!forceRefresh && trendingCache.data && trendingCache.expiresAt > now) {
    return res.json(trendingCache.data);
  }

  try {
    const seed = forceRefresh ? Math.floor(Math.random() * 100) : 0;
    const [globalHits, intlMix, indoHits, chillHits] = await Promise.all([
      fetchLiveChartSection('us', 10, pickPoolQuery(GLOBAL_TRENDING_POOLS.globalViral, seed)),
      fetchLiveChartSection(seed % 2 === 0 ? 'gb' : 'kr', 10, pickPoolQuery(GLOBAL_TRENDING_POOLS.internationalMix, seed + 1)),
      fetchLiveChartSection('id', 10, pickPoolQuery(GLOBAL_TRENDING_POOLS.indoHits, seed + 2)),
      searchCleanMusic(pickPoolQuery(GLOBAL_TRENDING_POOLS.chillLounge, seed + 3), 10)
    ]);

    const result = {
      refreshedAt: now,
      sections: [
        { title: 'Top Charts Global', subtitle: 'Tangga lagu populer dunia saat ini', id: 'global-hits', layout: 'chart', items: globalHits },
        { title: 'International Mix', subtitle: 'Pop, R&B, K-Pop & Indie pilihan', id: 'intl-mix', layout: 'shelf', items: intlMix },
        { title: 'Top Hits Indonesia', subtitle: 'Lagu yang sedang ramai di Indonesia', id: 'indo-hits', layout: 'shelf', items: indoHits },
        { title: 'Chill & Late Night', subtitle: 'R&B, Soul & Indie santai', id: 'lofi-hits', layout: 'shelf', items: chillHits }
      ]
    };

    trendingCache.data = result;
    trendingCache.expiresAt = now + (5 * 60 * 1000); // 5-minute fresh cache
    res.json(result);
  } catch (err) {
    console.error('Trending fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch trending' });
  }
});

// ----------------------------------------------------
// 3b. PERSONALIZED "YANG MUNGKIN ANDA SUKA" & SIMILAR-TRACK RADIO ENDPOINT
// ----------------------------------------------------
async function getYouTubeMusicRadio(videoId) {
  if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return [];
  try {
    const res = await fetch('https://music.youtube.com/youtubei/v1/next', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'X-YouTube-Client-Name': '67',
        'X-YouTube-Client-Version': '1.20240101.01.00',
        'Origin': 'https://music.youtube.com'
      },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20240101.01.00', hl: 'en', gl: 'US' } },
        videoId,
        playlistId: `RDAMVM${videoId}`,
        isAudioOnly: true
      })
    });
    if (!res.ok) return [];
    const data = await res.json();
    const contents =
      data?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer?.watchNextTabbedResultsRenderer
        ?.tabs?.[0]?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer?.contents || [];

    const songs = [];
    const seen = new Set([videoId]);
    for (const entry of contents) {
      const v = entry.playlistPanelVideoRenderer;
      if (!v || !v.videoId || seen.has(v.videoId)) continue;
      seen.add(v.videoId);

      const title = v.title?.runs?.[0]?.text || '';
      const artistRuns = (v.longBylineText?.runs || []).map(r => r.text?.trim()).filter(t => t && t !== '•' && t !== '&');
      const artist = artistRuns[0] || v.shortBylineText?.runs?.[0]?.text || 'Unknown Artist';
      const duration = v.lengthText?.runs?.[0]?.text?.trim() || '';
      const thumbs = v.thumbnail?.thumbnails || [];
      const bestThumb = thumbs.length > 0 ? thumbs[thumbs.length - 1].url : `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;

      const candidate = {
        id: v.videoId,
        title: cleanTitle(title),
        artist,
        duration: duration.includes(':') ? duration : '',
        durationSec: parseDuration(duration),
        thumbnail: bestThumb,
        engine: 'ytmusic'
      };
      if (isCleanSingleTrack(candidate)) {
        songs.push(candidate);
      }
    }
    return songs;
  } catch (err) {
    console.warn('YTMusic radio error:', err.message);
    return [];
  }
}

app.post('/api/recommendations', async (req, res) => {
  try {
    const artists = Array.isArray(req.body?.artists)
      ? req.body.artists.filter(a => typeof a === 'string').slice(0, 5)
      : [];
    const genres = Array.isArray(req.body?.genres)
      ? req.body.genres.filter(g => typeof g === 'string').slice(0, 3)
      : [];
    const seedTracks = Array.isArray(req.body?.seedTracks)
      ? req.body.seedTracks.filter(st => st && typeof st.id === 'string' && TRACK_ID_RE.test(st.id)).slice(0, 4)
      : [];
    const rawCur = req.body?.currentSong;
    const currentSong = (rawCur && typeof rawCur === 'object' && typeof rawCur.id === 'string' && TRACK_ID_RE.test(rawCur.id))
      ? rawCur
      : null;
    const excludeSet = new Set(
      (Array.isArray(req.body?.excludeIds) ? req.body.excludeIds : []).filter(id => typeof id === 'string')
    );
    if (currentSong?.id) excludeSet.add(currentSong.id);

    const excludedBaseTitles = new Set(
      (Array.isArray(req.body?.excludeTitles) ? req.body.excludeTitles : [])
        .filter(t => typeof t === 'string')
        .map(normalizeBaseTitle)
        .filter(Boolean)
    );
    if (currentSong?.title) {
      const curBase = normalizeBaseTitle(currentSong.title);
      if (curBase) excludedBaseTitles.add(curBase);
    }

    const lowerArtists = artists.map(a => a.toLowerCase().trim()).filter(Boolean);
    const lowerGenres = genres.map(g => g.toLowerCase().trim()).filter(Boolean);

    const tasks = [];

    // 1. If currentSong is given (Radio mode from Search/Single track), prioritize YouTube Music Automix Radio!
    // This returns tracks with the exact same genre, mood, and sonic vibe as currentSong.
    if (currentSong?.id) {
      tasks.push({ type: 'radio', priority: 95, promise: getYouTubeMusicRadio(currentSong.id).catch(() => []) });
    } else if (seedTracks.length > 0) {
      // For Home "Yang Mungkin Anda Suka", also mix in similar-track radio from user's top seed tracks
      seedTracks.slice(0, 2).forEach(st => {
        if (st?.id) {
          tasks.push({ type: 'radio', priority: 55, promise: getYouTubeMusicRadio(st.id).catch(() => []) });
        }
      });
    }

    // 2. Query favorite artists directly (when not pure single-song radio, or as secondary supplement)
    const artistLimit = currentSong?.id ? 2 : 4;
    artists.slice(0, artistLimit).forEach((artist) => {
      tasks.push({ type: 'artist', artist: artist.toLowerCase(), promise: searchCleanMusic(`${artist} top songs`, 10).catch(() => []) });
    });

    // 3. Query genre hits only as secondary flavor
    if (!currentSong?.id) {
      genres.slice(0, 2).forEach((g) => {
        tasks.push({ type: 'genre', genre: g.toLowerCase(), promise: searchCleanMusic(`${g} hits`, 8).catch(() => []) });
      });
    }

    // 4. Fallback when user has no listening history yet
    if (tasks.length === 0) {
      ['NIKI', 'Tulus', 'Hindia', 'The Weeknd', 'Sabrina Carpenter'].forEach(a => {
        tasks.push({ type: 'fallback', artist: a.toLowerCase(), promise: searchCleanMusic(a, 6).catch(() => []) });
      });
    }

    const results = await Promise.all(tasks.map(t => t.promise));
    const seen = new Set();
    const seenBaseTitles = new Set(excludedBaseTitles);
    const candidates = [];

    tasks.forEach((task, idx) => {
      const batch = results[idx] || [];
      for (const item of batch) {
        if (!item || !item.id || seen.has(item.id) || excludeSet.has(item.id)) continue;

        const itemBaseTitle = normalizeBaseTitle(item.title);
        if (itemBaseTitle && seenBaseTitles.has(itemBaseTitle)) continue;

        const itemArtist = (item.artist || '').toLowerCase();
        const itemTitle = (item.title || '').toLowerCase();

        // Strict verification: if from an artist query, reject unrelated YouTube results!
        if (task.type === 'artist') {
          const matchesTarget = itemArtist.includes(task.artist) || task.artist.includes(itemArtist) || itemTitle.includes(task.artist);
          if (!matchesTarget) continue;
        }

        seen.add(item.id);
        if (itemBaseTitle) seenBaseTitles.add(itemBaseTitle);

        let score = Math.random() * 14;

        if (task.type === 'radio') {
          score += (task.priority || 80);
        }

        const matchesAnyFavArtist = lowerArtists.some(a => itemArtist.includes(a) || a.includes(itemArtist));
        if (matchesAnyFavArtist && !currentSong?.id) score += 55;
        else if (task.type === 'genre') score += 22;

        if (lowerGenres.some(g => itemTitle.includes(g) || itemArtist.includes(g))) {
          score += 12;
        }
        if (item.durationSec >= 90 && item.durationSec <= 360) {
          score += 10;
        }

        candidates.push({ item, score });
      }
    });

    candidates.sort((a, b) => b.score - a.score);

    // Allow up to 5 tracks per artist when user has few favorite artists, 3 otherwise
    const maxPerArtist = lowerArtists.length <= 2 ? 5 : 3;
    const artistCount = {};
    const combined = [];
    for (const { item } of candidates) {
      const key = (item.artist || 'unknown').toLowerCase().split(/[,&]/)[0].trim();
      artistCount[key] = (artistCount[key] || 0) + 1;
      if (artistCount[key] > maxPerArtist && candidates.length > 16) continue;
      combined.push(item);
      if (combined.length >= 16) break;
    }

    const parts = [];
    if (artists.length > 0) parts.push(`Artis: ${artists.slice(0, 3).join(', ')}`);
    if (genres.length > 0) parts.push(`Genre: ${genres.slice(0, 2).join(', ')}`);
    const subtitle = parts.length > 0
      ? `Diracik dari ${parts.join(' • ')}`
      : 'Mix pilihan lagu populer lintas genre';

    res.json({
      album: {
        id: 'for-you-mix',
        title: 'Yang Mungkin Anda Suka',
        subtitle,
        artists,
        genres,
        items: combined
      }
    });
  } catch (err) {
    console.error('Recommendations error:', err.message);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// ----------------------------------------------------
// 3c. IMPORT PLAYLIST FROM SPOTIFY & YOUTUBE
// ----------------------------------------------------
app.post('/api/import-playlist', async (req, res) => {
  const rawUrl = (typeof req.body?.url === 'string' ? req.body.url : '').trim();
  if (!rawUrl || rawUrl.length > 512) {
    return res.status(400).json({ error: 'Masukkan link playlist Spotify atau YouTube.' });
  }

  let parsedImportUrl;
  try {
    parsedImportUrl = new URL(rawUrl);
  } catch {
    return res.status(400).json({ error: 'Format URL playlist tidak valid.' });
  }
  const importHost = parsedImportUrl.hostname.toLowerCase();
  const isYtHost = importHost === 'youtube.com' || importHost === 'www.youtube.com' || importHost === 'music.youtube.com' || importHost === 'm.youtube.com' || importHost === 'youtu.be';
  const isSpotifyHost = importHost === 'open.spotify.com';

  try {
    // 1. YouTube / YouTube Music Playlist
    const ytListMatch = parsedImportUrl.searchParams.get('list');
    if (isYtHost && ytListMatch && /^[a-zA-Z0-9_-]{8,128}$/.test(ytListMatch)) {
      const listId = ytListMatch;

      // Fetch playlist via YouTube Data-less scrape (yt-search handles up to ~200)
      const pl = await ytSearch({ listId });
      const videos = Array.isArray(pl?.videos) ? pl.videos : [];
      if (videos.length === 0) {
        return res.status(404).json({ error: 'Playlist YouTube kosong atau bersifat pribadi.' });
      }
      const songs = videos.filter(v => v.videoId).map(v => ({
        id: v.videoId,
        title: cleanTitle(v.title || 'Tanpa Judul'),
        artist: v.author?.name || 'YouTube',
        duration: v.duration?.timestamp || '',
        durationSec: v.duration?.seconds || 0,
        thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        engine: 'ytmusic'
      }));
      return res.json({
        source: 'youtube',
        title: pl.title || 'Playlist YouTube',
        songs
      });
    }

    // 2. Spotify Playlist or Album (via public embed metadata)
    const spMatch = isSpotifyHost
      ? parsedImportUrl.pathname.match(/^\/(?:intl-[a-z-]+\/)?(playlist|album)\/([a-zA-Z0-9]{10,64})/i)
      : null;
    if (spMatch) {
      const spType = spMatch[1].toLowerCase();
      const spId = spMatch[2];

      // Try multiple embed pages to get all tracks (Spotify embed paginates at ~100)
      let trackList = [];
      let playlistTitle = 'Playlist Spotify';

      const fetchEmbed = async (url) => {
        const r = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
          },
          signal: AbortSignal.timeout(12000)
        });
        if (!r.ok) return null;
        const html = await r.text();
        const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
        if (!m) return null;
        return JSON.parse(m[1]);
      };

      const nextData = await fetchEmbed(`https://open.spotify.com/embed/${spType}/${spId}`);
      if (!nextData) {
        return res.status(404).json({ error: 'Playlist Spotify tidak dapat diakses (pastikan bersifat Publik).' });
      }

      const entity = nextData?.props?.pageProps?.state?.data?.entity;
      trackList = Array.isArray(entity?.trackList) ? [...entity.trackList] : [];
      playlistTitle = entity?.name || entity?.title || playlistTitle;

      if (trackList.length === 0) {
        return res.status(404).json({ error: 'Playlist Spotify kosong atau tidak publik.' });
      }

      const tracksToResolve = trackList.slice(0, 200); // cap at 200 tracks to prevent DoS
      const songs = [];

      // Resolve tracks in batches of 5 via YouTube Music
      for (let i = 0; i < tracksToResolve.length; i += 5) {
        const batch = tracksToResolve.slice(i, i + 5);
        const resolved = await Promise.all(
          batch.map(async (t) => {
            try {
              const title = t.title || '';
              const artist = t.subtitle || '';
              if (!title) return null;
              const hits = await searchYouTubeMusic(`${artist} ${title}`.trim());
              const pick = hits.find(isCleanSingleTrack) || hits[0];
              if (!pick) return null;
              return {
                ...pick,
                title: title || pick.title,
                artist: artist || pick.artist
              };
            } catch {
              return null;
            }
          })
        );
        resolved.forEach(s => { if (s) songs.push(s); });
      }

      if (songs.length === 0) {
        return res.status(404).json({ error: 'Tidak ada lagu yang berhasil dicocokkan dari playlist Spotify.' });
      }

      return res.json({
        source: 'spotify',
        title: playlistTitle,
        songs
      });
    }

    return res.status(400).json({ error: 'Link tidak dikenali. Gunakan link playlist Spotify atau YouTube.' });
  } catch (err) {
    console.error('Import playlist error:', err.message);
    return res.status(500).json({ error: 'Gagal mengimpor playlist. Coba lagi.' });
  }
});

// ----------------------------------------------------
// 4. LYRICS ENDPOINT (Synced & Plain via LRCLIB + Fallback)
// ----------------------------------------------------
function cleanLyricsText(str = '') {
  return str
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\((official\s*(music\s*)?video|official\s*audio|audio|lyrics?|lirik|terjemahan|sub\s*indo|remaster(ed)?|live|explicit|visualizer|album version|mv|hd|hq|4k|slowed|reverb|sped\s*up|speed\s*up|nightcore|cover)[^)]*\)/gi, ' ')
    .replace(/\|+/g, ' ')
    .replace(/\b(feat\.?|ft\.?|prod\.?\s*by)\s+[^-\(\]\[]+/gi, ' ')
    .replace(/[-–—]\s*(official\s*(music\s*)?video|official\s*audio|audio|lyrics?|lirik|mv|hd|hq|4k)\b.*/gi, '')
    .replace(/\b(official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics?|lirik|terjemahan|sub\s*indo|visualizer|hd|hq|4k)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanArtistName(str = '') {
  return str
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[-–—]\s*topic/gi, '')
    .replace(/vevo$/i, '')
    .replace(/\bofficial\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normStr(s = '') {
  return s
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordOverlapRatio(a, b) {
  const wa = new Set(normStr(a).split(' ').filter(Boolean));
  const wb = new Set(normStr(b).split(' ').filter(Boolean));
  if (wa.size === 0 || wb.size === 0) return 0;
  let hits = 0;
  for (const w of wa) {
    if (wb.has(w)) hits++;
  }
  return hits / Math.max(wa.size, wb.size);
}

function pickBestLyricMatch(items, targetTrack, targetArtist, targetDuration, strictDuration = false) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const withLyrics = items.filter(it => (it.syncedLyrics && it.syncedLyrics.trim()) || (it.plainLyrics && it.plainLyrics.trim()));
  if (withLyrics.length === 0) return null;

  const nTargetTrack = normStr(targetTrack);
  const nTargetArtist = normStr(targetArtist);
  const dur = targetDuration && !isNaN(targetDuration) && Number(targetDuration) > 0 ? Number(targetDuration) : 0;

  let best = null;
  let bestScore = -Infinity;

  for (const it of withLyrics) {
    const nTrack = normStr(it.trackName || it.name || '');
    const nArtist = normStr(it.artistName || '');
    let score = 0;

    // Title relevance (required so artist+duration alone never picks a wrong track)
    let titleScore = 0;
    const tRatio = wordOverlapRatio(nTrack, nTargetTrack);
    if (nTrack === nTargetTrack) titleScore = 65;
    else if (nTargetTrack && (nTrack.includes(nTargetTrack) || nTargetTrack.includes(nTrack))) titleScore = 42;
    else titleScore = Math.round(tRatio * 48);
    if (nTargetTrack && titleScore < 25) continue;
    score += titleScore;

    // Penalize mismatched edition/variant tags (live, remix, sped up, slowed, karaoke, acoustic)
    const variantRe = /\b(live|acoustic|remix|cover|karaoke|instrumental|sped\s*up|speed\s*up|slowed|nightcore|8d)\b/i;
    const targetHasVar = variantRe.test(targetTrack || '');
    const candHasVar = variantRe.test(it.trackName || it.name || '');
    if (targetHasVar !== candHasVar) score -= 24;

    // Artist relevance (strictly penalize wrong artists so common titles never match unrelated songs)
    if (nTargetArtist) {
      if (nArtist === nTargetArtist) score += 60;
      else if (nArtist.includes(nTargetArtist) || nTargetArtist.includes(nArtist)) score += 45;
      else {
        const aRatio = wordOverlapRatio(nArtist, nTargetArtist);
        if (aRatio >= 0.4) score += Math.round(aRatio * 35);
        else score -= 70;
      }
    }

    // Duration proximity check (prevents wrong version / out-of-sync LRC)
    let allowSynced = Boolean(it.syncedLyrics && it.syncedLyrics.trim());
    if (dur > 0 && it.duration > 0) {
      const diff = Math.abs(it.duration - dur);
      if (diff <= 2) score += 60;
      else if (diff <= 5) score += 38;
      else if (diff <= 10) score += 12;
      else if (diff <= 18) score -= 15;
      else {
        if (strictDuration) continue;
        score -= 65;
      }
      // Lagu biasa: beda lebih dari 7 detik berarti waktunya pasti meleset (versi sped up/slowed diskalakan di aplikasi)
      if (diff > 7 && !/\b(sped\s*up|speed\s*up|nightcore|slowed)\b/i.test(targetTrack)) allowSynced = false;
    }

    // Strongly prefer synced lyrics over plain-only lyrics (only when duration is compatible)
    if (allowSynced) score += 45;

    if (score > bestScore) {
      bestScore = score;
      best = { ...it, syncedLyrics: allowSynced ? it.syncedLyrics : null };
    }
  }

  // Reject weak/mismatched ("ngaco") results
  if (!best || bestScore < 55) return null;

  return {
    syncedLyrics: best.syncedLyrics || null,
    plainLyrics: best.plainLyrics || null,
    lrcDuration: best.duration || null
  };
}

async function fetchLrcLibJson(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'MiraveMusic/1.0' }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

app.get('/api/lyrics', async (req, res) => {
  const { track, artist, duration } = req.query;
  if (!track) {
    return res.status(400).json({ error: 'Track name required' });
  }

  const cleanTrack = cleanLyricsText(track);
  const cleanArtist = cleanArtistName(artist || '');
  const primaryArtist = cleanArtist.split(/[,&\/]|\bx\b/i)[0].trim();
  const durNum = duration && !isNaN(duration) && Number(duration) > 0 ? Math.round(Number(duration)) : 0;

  // Detect "Artist - Title" or "Title - Artist" pattern inside YouTube video titles
  let splitArtist = '';
  let splitTitle = '';
  const dashMatch = cleanTrack.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dashMatch) {
    const p1 = cleanArtistName(dashMatch[1]);
    const p2 = cleanArtistName(dashMatch[2]);
    const nArt = normStr(primaryArtist);
    if (nArt && normStr(p2).includes(nArt)) {
      splitTitle = cleanLyricsText(dashMatch[1]);
      splitArtist = p2;
    } else {
      splitArtist = p1;
      splitTitle = cleanLyricsText(dashMatch[2]);
    }
  }

  const durBucket = durNum > 0 ? Math.round(durNum / 5) : 0;
  const cacheKey = `${cleanTrack.toLowerCase()}|${cleanArtist.toLowerCase()}|${durBucket}`;
  if (lyricsCache.has(cacheKey)) {
    return res.json(lyricsCache.get(cacheKey));
  }

  try {
    let found = null;
    let plainFallback = null;

    // 1. Exact LRCLIB /api/get (with duration, then without duration)
    const getUrls = [];
    if (cleanTrack) {
      let u1 = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTrack)}`;
      if (primaryArtist) u1 += `&artist_name=${encodeURIComponent(primaryArtist)}`;
      if (durNum > 0) u1 += `&duration=${durNum}`;
      getUrls.push(u1);

      if (durNum > 0) {
        let u2 = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTrack)}`;
        if (primaryArtist) u2 += `&artist_name=${encodeURIComponent(primaryArtist)}`;
        getUrls.push(u2);
      }
    }

    for (const u of getUrls) {
      const data = await fetchLrcLibJson(u);
      if (data && data.syncedLyrics && data.syncedLyrics.trim()) {
        // If duration is known and differs by > 4s on a non-duration URL, save as fallback and let /api/search find a closer match;
        // if > 25s off, don't fall back to mismatched synced timestamps.
        if (durNum > 0 && data.duration > 0 && Math.abs(data.duration - durNum) > 4) {
          const allowSyncedFallback = Math.abs(data.duration - durNum) <= 7;
          plainFallback = plainFallback || { syncedLyrics: allowSyncedFallback ? data.syncedLyrics : null, plainLyrics: data.plainLyrics || null, lrcDuration: data.duration };
          continue;
        }
        found = { syncedLyrics: data.syncedLyrics, plainLyrics: data.plainLyrics || null, lrcDuration: data.duration || null };
        break;
      } else if (!plainFallback && data && data.plainLyrics && data.plainLyrics.trim()) {
        plainFallback = { syncedLyrics: null, plainLyrics: data.plainLyrics, lrcDuration: data.duration || null };
      }
    }

    // 2. Structured & fuzzy LRCLIB /api/search fallbacks (prioritize syncedLyrics!)
    if (!found) {
      const searchPlans = [];
      if (splitTitle && splitArtist) {
        searchPlans.push({
          url: `https://lrclib.net/api/search?track_name=${encodeURIComponent(splitTitle)}&artist_name=${encodeURIComponent(splitArtist)}`,
          t: splitTitle, a: splitArtist, strictDur: false
        });
        searchPlans.push({
          url: `https://lrclib.net/api/search?q=${encodeURIComponent(`${splitArtist} ${splitTitle}`)}`,
          t: splitTitle, a: splitArtist, strictDur: false
        });
        searchPlans.push({
          url: `https://lrclib.net/api/search?q=${encodeURIComponent(splitTitle)}`,
          t: splitTitle, a: splitArtist || primaryArtist, strictDur: true
        });
      }
      if (primaryArtist) {
        searchPlans.push({
          url: `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(primaryArtist)}`,
          t: cleanTrack, a: primaryArtist, strictDur: false
        });
        searchPlans.push({
          url: `https://lrclib.net/api/search?q=${encodeURIComponent(`${cleanTrack} ${primaryArtist}`)}`,
          t: cleanTrack, a: primaryArtist, strictDur: false
        });
      }
      // Track-only search with strict duration check, keeping artist validation active!
      searchPlans.push({
        url: `https://lrclib.net/api/search?q=${encodeURIComponent(cleanTrack)}`,
        t: cleanTrack, a: primaryArtist, strictDur: true
      });
      searchPlans.push({
        url: `https://lrclib.net/api/search?q=${encodeURIComponent(cleanTrack)}`,
        t: cleanTrack, a: primaryArtist, strictDur: false
      });

      for (const plan of searchPlans) {
        const items = await fetchLrcLibJson(plan.url);
        const match = pickBestLyricMatch(items, plan.t, plan.a, durNum, plan.strictDur);
        if (match && match.syncedLyrics) {
          found = match;
          break;
        } else if (match && !plainFallback) {
          plainFallback = match;
        }
      }
    }

    if (!found && plainFallback) {
      found = plainFallback;
    }

    // 3. Secondary plain-lyrics fallback via lyrics.ovh
    if (!found) {
      const ovhArtist = splitArtist || primaryArtist;
      const ovhTitle = splitTitle || cleanTrack;
      if (ovhArtist && ovhTitle) {
        const ovhData = await fetchLrcLibJson(
          `https://api.lyrics.ovh/v1/${encodeURIComponent(ovhArtist)}/${encodeURIComponent(ovhTitle)}`
        );
        if (ovhData && ovhData.lyrics && ovhData.lyrics.trim()) {
          found = { syncedLyrics: null, plainLyrics: ovhData.lyrics.trim() };
        }
      }
    }

    if (found) {
      setBoundedCache(lyricsCache, cacheKey, found, 500);
      return res.json(found);
    }

    return res.json({ syncedLyrics: null, plainLyrics: null });
  } catch (err) {
    console.error('Lyrics error:', err.message);
    res.json({ syncedLyrics: null, plainLyrics: null });
  }
});

// ----------------------------------------------------
// 4b. IMAGE PROXY (For Canvas Album Color Extraction)
// ----------------------------------------------------
const ALLOWED_IMAGE_HOSTS = new Set([
  'i.ytimg.com',
  'i9.ytimg.com',
  'img.youtube.com',
  'yt3.ggpht.com',
  'yt3.googleusercontent.com',
  'lh3.googleusercontent.com',
  'lh3.ggpht.com',
  'i.scdn.co',
  'mosaic.scdn.co',
  'image-cdn-ak.spotifycdn.com',
  'image-cdn-fa.spotifycdn.com',
  'i1.sndcdn.com',
  'a1.sndcdn.com'
]);

function isAllowedImageHost(hostname = '') {
  const h = hostname.toLowerCase();
  if (ALLOWED_IMAGE_HOSTS.has(h)) return true;
  if (/^i\d*\.ytimg\.com$/.test(h)) return true;
  if (/^(?:lh|yt)\d+\.(?:googleusercontent|ggpht)\.com$/.test(h)) return true;
  if (/^is\d+-ssl\.mzstatic\.com$/.test(h)) return true;
  if (/^[a-z0-9-]+\.sndcdn\.com$/.test(h)) return true;
  return false;
}

const SAFE_PROXY_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif'
]);

app.get('/api/image-proxy', async (req, res) => {
  const rawUrl = req.query.url;
  if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.length > 2048) {
    return res.status(400).json({ error: 'Missing or invalid url parameter' });
  }
  try {
    let currentUrl = new URL(rawUrl);
    if (currentUrl.protocol !== 'https:' || !isAllowedImageHost(currentUrl.hostname)) {
      return res.status(403).json({ error: 'Image host not allowed' });
    }

    // Manually validate redirects so an allowed host cannot redirect to an internal/disallowed IP
    let imgRes = null;
    for (let hops = 0; hops < 3; hops++) {
      imgRes = await fetch(currentUrl.toString(), {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        redirect: 'manual',
        signal: AbortSignal.timeout(8000)
      });
      if (imgRes.status >= 300 && imgRes.status < 400) {
        const loc = imgRes.headers.get('location');
        if (!loc) return res.status(502).json({ error: 'Invalid redirect' });
        const nextUrl = new URL(loc, currentUrl);
        if (nextUrl.protocol !== 'https:' || !isAllowedImageHost(nextUrl.hostname)) {
          return res.status(403).json({ error: 'Redirect target not allowed' });
        }
        currentUrl = nextUrl;
        continue;
      }
      break;
    }

    if (!imgRes || !imgRes.ok) {
      return res.status(imgRes?.status || 502).end();
    }
    const contentType = (imgRes.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
    if (!SAFE_PROXY_IMAGE_TYPES.has(contentType)) {
      return res.status(415).json({ error: 'Upstream response is not a supported raster image' });
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.length > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Image too large' });
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buf);
  } catch {
    res.status(500).json({ error: 'Failed to proxy image' });
  }
});

// ----------------------------------------------------
// 5. NETWORK INFO & QR CODE (For Easy Mobile Pairing)
// ----------------------------------------------------
app.get('/api/network-info', async (req, res) => {
  const remoteIp = (req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
  let mobileUrl;
  let localIp;
  let port = PORT;

  if (process.env.VERCEL) {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const safeHost = /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(rawHost) ? rawHost : 'mirave-music.vercel.app';
    mobileUrl = `https://${safeHost}`;
    localIp = safeHost;
    port = 443;
  } else if (!['127.0.0.1', '::1', 'localhost'].includes(remoteIp)) {
    return res.status(403).json({ error: 'Network info is only available locally' });
  } else {
    localIp = getLocalNetworkIp();
    mobileUrl = `http://${localIp}:${PORT}`;
  }

  try {
    const qrCodeDataUrl = await QRCode.toDataURL(mobileUrl, {
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#ffffff'
      },
      width: 256
    });

    res.json({
      port,
      localIp,
      mobileUrl,
      qrCodeDataUrl,
      isCloud: Boolean(process.env.VERCEL)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate QR' });
  }
});

// ----------------------------------------------------
// Helpers
// ----------------------------------------------------
function cleanTitle(str) {
  if (!str) return '';
  return str
    .replace(/(\(|\[)(Official Video|Official Audio|Music Video|Lyric Video|Audio|MV|HD|4K)(\)|\])/gi, '')
    .trim();
}

function parseDuration(str) {
  if (!str) return 0;
  const parts = str.split(':').map(Number);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatViews(num) {
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + 'B views';
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M views';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K views';
  return num + ' views';
}

app.get('/healthz', (req, res) => {
  res.json({ ok: true });
});

// Global error handler (prevent stack trace leaks)
app.use((err, _req, res, _next) => {
  console.error('Server error:', err.message);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  res.status(err.status || 500).json({ error: 'Internal server error' });
});

export function startMiraveServer(listenPort = PORT) {
  return new Promise((resolve, reject) => {
    const server = app.listen(listenPort, '0.0.0.0', () => {
      const addr = server.address();
      const activePort = typeof addr === 'object' && addr ? addr.port : listenPort;
      const localIp = getLocalNetworkIp();
      console.log(`\n======================================================`);
      console.log(`  MIRAVE - MODERN AD-FREE MUSIC (MOBILE & PC)         `);
      console.log(`======================================================`);
      console.log(`  Desktop (PC):  http://localhost:${activePort}`);
      console.log(`  Mobile (HP):   http://${localIp}:${activePort}`);
      console.log(`======================================================\n`);

      // Buka browser secara otomatis hanya di lingkungan desktop lokal
      const isHeadless = Boolean(
        process.env.RENDER ||
        process.env.RAILWAY_ENVIRONMENT ||
        process.env.KOYEB_APP_NAME ||
        process.env.NO_OPEN ||
        process.env.MIRAVE_EMBEDDED ||
        (process.env.PREFIX || '').includes('com.termux')
      );
      if (!isHeadless) {
        const url = `http://localhost:${activePort}`;
        const opener = process.platform === 'win32'
          ? `start "" "${url}"`
          : (process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`);
        exec(opener, () => {});
      }
      resolve({ server, port: activePort });
    });
    server.on('error', (err) => reject(err));
  });
}

// Start Server on all interfaces (0.0.0.0) when running standalone or with MIRAVE_AUTO_START=1 (skip on Vercel or Electron import)
if (!process.env.VERCEL && (!process.env.MIRAVE_EMBEDDED || process.env.MIRAVE_AUTO_START === '1')) {
  startMiraveServer(PORT).catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}

export default app;
