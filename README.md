# Mirave Music

Ad-free, high-performance music streaming web application and Android APK with multi-engine search, synchronized lyrics, Web Audio equalizer, and adaptive themes.

> [!NOTE]
> **Recommended: Install the App or Run Locally**
> For the best experience, we strongly recommend installing the Android APK / desktop release package or running Mirave Music locally (`start.bat` on Windows / `./start.sh` on Linux/macOS). The hosted web version is not as optimal as running locally due to serverless/network limitations (such as stream resolution speed, Web Audio equalizer/visualizer behavior, and playback stability).

## Features

- Multi-Engine Search: Search tracks across YouTube Music, YouTube Standard, and SoundCloud with instant fallback.
- Reliable Audio Streaming: Parallel stream resolution, fast DRM detection on HLS segments, and automatic YouTube IFrame Player fallback for uninterrupted playback.
- Synchronized Lyrics: Real-time 60fps lyrics synchronization with tempo scaling for sped-up and slowed+reverb tracks, manual offset adjustment, and full-screen Apple Zoom mode.
- Web Audio Equalizer and Effects: 3-band EQ, bass boost, treble boost, lowpass filter, reverb, 8D spatial audio, playback speed and pitch controls, and live canvas visualizer.
- Offline Library and Playlists: Save tracks offline, import local FLAC/MP3/WAV files, create custom playlists, import playlists, and track listening history.
- Adaptive Themes: Default, OLED Black, Liquid Glass (with dynamic album cover ambient colors), Glassmorphism, Material You, Comic, and PC-only Custom Wallpaper Studio.
- Cross-Platform Support: Works on desktop browsers, mobile browsers, Vercel Serverless, and Android APK (Capacitor) with native back-gesture navigation and one-tap APK install from the web.

## Quick Start (Local)

```bash
npm install
npm start
```

Open `http://localhost:3000` on PC or your local network IP on mobile.

## Run on Linux

1. Make sure Node.js and npm are installed:
   - Ubuntu / Debian: `sudo apt update && sudo apt install -y nodejs npm`
   - Fedora: `sudo dnf install -y nodejs npm`
   - Arch Linux: `sudo pacman -S nodejs npm`
2. Run the startup script (automatically installs dependencies if missing and starts the server):
   ```bash
   chmod +x start.sh
   ./start.sh
   ```
3. Open `http://localhost:3000` in your browser if it does not open automatically.

## Android APK Build

```bash
npx cap sync android
cd android && ./gradlew assembleDebug
```
