@echo off
title Aura Music Player
cd /d "%~dp0"

echo ======================================================
echo   AURA MUSIC PLAYER (PC ^& HP)
echo ======================================================
echo.

:: 1. Cek apakah dijalankan langsung dari dalam zip (file server.js tidak ada di folder)
if not exist "%~dp0server.js" (
    echo [PERHATIAN PENTING]
    echo File aplikasi tidak ditemukan lengkap di folder ini!
    echo.
    echo Penyebab:
    echo Anda membuka start.bat langsung dari dalam file ZIP tanpa mengekstraknya.
    echo.
    echo Solusi:
    echo 1. Tutup jendela ini.
    echo 2. Klik kanan file ZIP (Aura-Music-Web-SiapPakai.zip).
    echo 3. Pilih "Extract All..." atau "Ekstrak Semua".
    echo 4. Buka folder hasil ekstrak tersebut, lalu jalankan start.bat dari sana.
    echo ======================================================
    echo.
    pause
    exit /b 1
)

:: 2. Cek Node.js
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js belum terpasang di komputer ini.
    echo Silakan unduh dan install dari https://nodejs.org
    echo.
    pause
    exit /b 1
)

:: 3. Cek node_modules
if not exist node_modules (
    echo [INFO] Mengunduh dependensi pertama kali...
    call npm install
    echo.
)

:: 4. Jalankan server & buka browser
echo [INFO] Membuka browser dan menjalankan server...
echo [INFO] Tekan Ctrl + C di jendela ini untuk mematikan.
echo ======================================================
echo.

start "" "http://localhost:3000"
node server.js

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Server berhenti dengan kode error %ERRORLEVEL%.
    pause
)
