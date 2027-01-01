@echo off
title Summit 2027 - Life Planner Server
cd /d "%~dp0"
echo ========================================================
echo   SUMMIT 2027 - LIFE PLANNER (KOMPRE & SKRIPSI)
echo   Menjalankan server lokal di http://localhost:8765
echo   Jangan tutup jendela ini selama menggunakan web app.
echo ========================================================
start "" "http://localhost:8765"
python -m http.server 8765 --bind 127.0.0.1
pause
