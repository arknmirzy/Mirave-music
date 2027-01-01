@echo off
title Mirave Music Player
cd /d "%~dp0"

echo ======================================================
echo   MIRAVE MUSIC PLAYER (PC ^& HP)
echo ======================================================
echo.

if not exist server.js goto :not_extracted
goto :check_node

:not_extracted
echo [PERHATIAN PENTING]
echo File aplikasi tidak ditemukan lengkap di folder ini!
echo.
echo Penyebab:
echo Anda membuka start.bat langsung dari dalam file ZIP tanpa mengekstraknya.
echo.
echo Solusi:
echo 1. Tutup jendela ini.
echo 2. Klik kanan file ZIP.
echo 3. Pilih Extract All atau Ekstrak Semua.
echo 4. Buka folder hasil ekstrak tersebut, lalu jalankan start.bat dari sana.
echo ======================================================
echo.
pause
exit /b 1

:check_node
where node >nul 2>&1
if errorlevel 1 goto :no_node
goto :check_modules

:no_node
echo [ERROR] Node.js belum terpasang di komputer ini.
echo Silakan unduh dan install dari https://nodejs.org
echo.
pause
exit /b 1

:check_modules
if not exist node_modules goto :install_modules
goto :run_server

:install_modules
echo [INFO] Mengunduh dependensi pertama kali...
echo Mohon tunggu sebentar sampai proses selesai...
echo.
call npm install
echo.

:run_server
echo [INFO] Membuka browser dan menjalankan server...
echo [INFO] Tekan Ctrl + C di jendela ini untuk mematikan.
echo ======================================================
echo.

start "" "http://localhost:3000"
node --max-old-space-size=64 server.js

if errorlevel 1 pause
