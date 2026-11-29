@echo off
setlocal enabledelayedexpansion
title Aura - Modern Music Player
cd /d "%~dp0"

echo ======================================================
echo   AURA - MODERN AD-FREE MUSIC STREAMING (HP ^& PC)
echo ======================================================
echo.

:: 1. Periksa apakah Node.js terinstall
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js tidak ditemukan di laptop ini!
    echo Silakan unduh dan install Node.js dari: https://nodejs.org
    echo Setelah install, jalankan kembali start.bat ini.
    echo.
    pause
    exit /b 1
)

:: 2. Periksa apakah folder node_modules ada
if not exist "node_modules\" (
    echo [INFO] Menyiapkan dependensi aplikasi pertama kali (npm install)...
    echo Mohon tunggu beberapa saat...
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Gagal mengunduh dependensi. Pastikan koneksi internet aktif.
        pause
        exit /b 1
    )
    echo [OK] Dependensi berhasil diinstall!
    echo.
)

:: 3. Buka browser otomatis
echo [INFO] Membuka pemutar musik di browser (http://localhost:3000)...
start http://localhost:3000

:: 4. Jalankan server
echo [INFO] Memulai server pemutar musik...
echo [INFO] Tekan Ctrl + C di jendela ini untuk mematikan server.
echo ======================================================
echo.
node server.js

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Terjadi kesalahan saat menjalankan server.
    pause
)
