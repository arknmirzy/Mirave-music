#!/usr/bin/env bash
# Mirave Music Player - Startup Script for Linux & macOS
set -e

# Pindah ke direktori script ini berada
cd "$(dirname "$0")"

echo "======================================================"
echo "  MIRAVE - MODERN AD-FREE MUSIC STREAMING (Linux/macOS)"
echo "======================================================"
echo ""

# 1. Cek Node.js
if ! command -v node >/dev/null 2>&1; then
    echo "❌ [ERROR] Node.js belum terinstall di sistem ini!"
    echo "Silakan install Node.js terlebih dahulu:"
    echo "  - Ubuntu/Debian: sudo apt update && sudo apt install -y nodejs npm"
    echo "  - Fedora:        sudo dnf install -y nodejs npm"
    echo "  - Arch Linux:    sudo pacman -S nodejs npm"
    echo "  - macOS (brew):  brew install node"
    echo "Atau download langsung dari: https://nodejs.org"
    echo ""
    read -p "Tekan [Enter] untuk keluar..."
    exit 1
fi

# 2. Cek dependensi node_modules
if [ ! -d "node_modules" ]; then
    echo "📦 [INFO] Dependensi belum ditemukan. Menjalankan 'npm install'..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ [ERROR] Gagal menginstall dependensi. Pastikan internet terhubung."
        read -p "Tekan [Enter] untuk keluar..."
        exit 1
    fi
    echo "✅ [OK] Dependensi berhasil diinstall!"
    echo ""
fi

# 3. Buka browser otomatis
URL="http://localhost:3000"
echo "🌐 [INFO] Membuka browser di $URL..."

if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 &
elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 &
else
    echo "💡 Silakan buka link berikut di browser: $URL"
fi

echo "🚀 [INFO] Menjalankan server Mirave Music..."
echo "💡 Tekan Ctrl + C untuk mematikan server."
echo "======================================================"
echo ""

node server.js
