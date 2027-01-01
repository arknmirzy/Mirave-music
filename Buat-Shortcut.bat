@echo off
title Buat Shortcut Mirave Music
cd /d "%~dp0"

if not exist server.js (
  echo [ERROR] Jalankan file ini dari dalam folder Mirave-Music yang sudah diekstrak.
  pause
  exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js belum terpasang. Install dari https://nodejs.org atau gunakan Mirave-Music-Setup.exe.
  pause
  exit /b 1
)

if not exist node_modules (
  echo [INFO] Mengunduh dependensi pertama kali...
  call npm install
)

> "%~dp0launch-silent.vbs" (
  echo Set WshShell = CreateObject("WScript.Shell"^)
  echo WshShell.CurrentDirectory = "%~dp0"
  echo WshShell.Run "cmd /c start """" ""http://localhost:3000"" && node --max-old-space-size=64 server.js", 0, False
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$s = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Mirave Music.lnk'); " ^
  "$s.TargetPath = 'wscript.exe'; " ^
  "$s.Arguments = '\"%~dp0launch-silent.vbs\"'; " ^
  "$s.WorkingDirectory = '%~dp0'; " ^
  "$s.Description = 'Mirave Music Player'; " ^
  "$s.Save()"

echo.
echo [SUKSES] Shortcut "Mirave Music" sudah dibuat di Desktop!
echo Sekarang tinggal klik 2x icon Mirave Music di Desktop tanpa perlu start.bat.
pause
