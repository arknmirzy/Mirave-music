# Mirave Music Player (`v1.1.0`)

Pemutar musik berbasis web bebas iklan dengan streaming YouTube/YouTube Music, efek audio (Speed, Pitch, Reverb, 8D, EQ), lirik tersinkronisasi 60 FPS, tema **Default / Liquid Glass / Doff Putih**, serta algoritma rekomendasi personal **Yang Mungkin Anda Suka**.

---

## Kebutuhan Sistem

- [Node.js](https://nodejs.org/) (versi **18** atau yang lebih baru).

---

## Cara Download & Instalasi

### Opsi A: Download dari GitHub Releases (Direkomendasikan)
1. Buka halaman **[Releases Terbaru (v1.1.0)](https://github.com/arknmirzy/Mirave-music/releases/latest)**.
2. Unduh file **`Mirave-Music.zip`**.
3. Ekstrak file ZIP tersebut, lalu masuk ke folder **`Mirave-Music`**.

### Opsi B: Menggunakan Git
- **Install baru:**
  ```bash
  git clone https://github.com/arknmirzy/Mirave-music.git
  cd Mirave-music
  ```
- **Jika sudah pernah clone sebelumnya (Update ke versi terbaru):**
  ```bash
  cd Mirave-music
  git pull origin main
  ```

---

## Cara Menjalankan

### 1. Di Windows
Di dalam folder hasil ekstrak/clone, klik dua kali (double click) file **`start.bat`**.
- Saat pertama kali dijalankan, skrip otomatis menjalankan `npm install`.
- Browser akan terbuka ke `http://localhost:3000`.

### 2. Di Linux / macOS
Pastikan **Node.js (>= 18)** sudah terpasang (`node -v`). Jika belum:
- **Ubuntu/Debian:** `sudo apt update && sudo apt install -y nodejs npm`
- **Fedora:** `sudo dnf install -y nodejs npm`
- **Arch Linux:** `sudo pacman -S nodejs npm`
- **macOS (Homebrew):** `brew install node`

Jalankan di terminal dari dalam folder project (`Mirave-Music` atau `Mirave-music`):
```bash
chmod +x start.sh
./start.sh
```
Atau jalankan secara manual:
```bash
npm install
npm start
```
Setelah server aktif, buka **`http://localhost:3000`** di browser (jika tidak terbuka otomatis).

---

## Jika Masih Muncul Versi Lama

1. **Matikan server lama** sebelum menjalankan versi baru (tekan `Ctrl + C` di terminal lama, atau di Linux/macOS jalankan `pkill -f "node server.js" || true`).
2. **Pastikan tidak masuk ke folder clone lama** — jika ingin install ulang bersih lewat Git, hapus folder lama dulu:
   ```bash
   pkill -f "node server.js" || true
   rm -rf Mirave-music
   git clone https://github.com/arknmirzy/Mirave-music.git
   cd Mirave-music
   chmod +x start.sh
   ./start.sh
   ```
3. **Hard Refresh browser** (`Ctrl + Shift + R` di Windows/Linux atau `Cmd + Shift + R` di macOS) agar cache Service Worker versi lama langsung terganti dengan tampilan terbaru.

---

## Cara Memutar dari HP (Wi-Fi Lokal)

1. Pastikan HP dan PC/laptop terhubung ke jaringan Wi-Fi yang sama.
2. Jalankan aplikasi di PC lewat `start.bat` atau `./start.sh`.
3. Buka alamat IP Mobile yang tampil di terminal (contoh: `http://192.168.1.31:3000`) atau scan QR Code dari menu pairing di aplikasi.
4. Di browser HP (Chrome / Safari), pilih **Tambahkan ke Layar Utama** / **Install App** untuk memasangnya seperti aplikasi biasa (PWA).

---

## Cara Mematikan Server

Di jendela terminal atau Command Prompt yang sedang berjalan, tekan **`Ctrl + C`**.
