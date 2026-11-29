@echo off
title Aura Music Player
cd /d "%~dp0"

echo ======================================================
echo   AURA MUSIC PLAYER (PC ^& HP)
echo ======================================================
echo.

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js belum terpasang di komputer ini.
    echo Silakan unduh dan install dari https://nodejs.org
    echo.
    pause
    exit /b 1
)

if not exist node_modules (
    echo [INFO] Mengunduh dependensi pertama kali...
    call npm install
    echo.
)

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
