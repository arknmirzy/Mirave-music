# Mirave Music Player

Pemutar musik berbasis web untuk memutar lagu secara lokal di komputer (PC/laptop) dan HP dalam satu jaringan Wi-Fi tanpa iklan.

---

## Kebutuhan Sistem

- [Node.js](https://nodejs.org/) (versi 18 atau yang lebih baru).

---

## Cara Menjalankan

### 1. Di Windows
Cukup klik dua kali (double click) file **`start.bat`**.
- Jika baru pertama kali dijalankan, skrip akan otomatis mengunduh dependensi (`npm install`).
- Browser akan langsung terbuka ke `http://localhost:3000`.

### 2. Di Linux / macOS
Pastikan **Node.js (>= 18)** sudah terpasang (cek dengan `node -v`). Jika belum:
- **Ubuntu/Debian:** `sudo apt update && sudo apt install -y nodejs npm`
- **Fedora:** `sudo dnf install -y nodejs npm`
- **Arch Linux:** `sudo pacman -S nodejs npm`
- **macOS (Homebrew):** `brew install node`

Lalu buka terminal, clone repositori ini (jika belum), dan jalankan:
```bash
git clone https://github.com/arknmirzy/Mirave-music.git
cd Mirave-music
chmod +x start.sh
./start.sh
```
Atau jalankan secara manual tanpa skrip:
```bash
npm install
npm start
```
Setelah server aktif, browser akan otomatis terbuka ke **`http://localhost:3000`** (jika tidak terbuka otomatis, buka alamat tersebut secara manual di browser).

---

## Cara Memutar dari HP (Wi-Fi Lokal)

1. Pastikan HP dan laptop terhubung ke jaringan Wi-Fi yang sama.
2. Jalankan aplikasi di laptop lewat `start.bat` atau `./start.sh`.
3. Perhatikan alamat IP lokal yang tampil di terminal, contoh:
   ```text
   Desktop (PC):  http://localhost:3000
   Mobile (HP):   http://192.168.1.31:3000
   ```
4. Buka browser di HP (Chrome / Safari), lalu ketik alamat IP Mobile tersebut.
5. Anda juga dapat memilih menu **Tambahkan ke Layar Utama** / **Install App** di browser HP untuk memasangnya seperti aplikasi biasa (PWA).

---

## Cara Mematikan Server

Di jendela terminal atau Command Prompt yang sedang berjalan, tekan **`Ctrl + C`**.
