@echo off
rem Lanternfall launcher: starts the little local server, then opens the game full-screen in Edge.
cd /d "%~dp0"
start "Lanternfall server" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
timeout /t 2 /nobreak >nul
set EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe
if not exist "%EDGE%" set EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe
start "" "%EDGE%" --app=http://localhost:8642/ --start-fullscreen --autoplay-policy=no-user-gesture-required --user-data-dir="%LOCALAPPDATA%\Lanternfall\browser"
