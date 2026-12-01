#!/usr/bin/env bash
set -e

echo "=========================================="
echo "  MIRAVE MUSIC - STANDALONE ANDROID MODE  "
echo "=========================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[1/3] Menginstal Node.js di Termux..."
  pkg update -y && pkg install -y nodejs-lts
fi

if [ ! -d "node_modules" ]; then
  echo "[2/3] Menginstal dependensi Mirave..."
  npm install --omit=dev
fi

echo "[3/3] Menjalankan server Mirave langsung di HP..."
echo "Buka Chrome di HP lalu kunjungi: http://localhost:3000"
echo "Tips: Ketuk tombol 'Pasang App' di pojok kanan atas untuk mode aplikasi."
echo ""

NO_OPEN=1 node server.js
