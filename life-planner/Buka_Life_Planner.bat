@echo off
title Summit 2027 - Life Planner Server (v2 - 4 Sesi/Hari)
cd /d "%~dp0"
echo ================================================================
echo   SUMMIT 2027 - LIFE PLANNER (KOMPRE 4 MINGGU + SKRIPSI + JUZ 30)
echo   Sesi 1: 09:00-12:00 ^| Sesi 2: 15:30-18:00
echo   Sesi 3 (Skripsi): 19:30-21:00 ^| Sesi 4 (Juz 30): 21:30-23:30
echo ================================================================
echo   Server lokal berjalan di: http://localhost:8765
echo   Jangan tutup jendela ini selama menggunakan web app.
echo ================================================================
start "" "http://localhost:8765/?v=2"
python -m http.server 8765 --bind 127.0.0.1
pause
