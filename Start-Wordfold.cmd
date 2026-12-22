@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Please install Node.js 22.13 or later from https://nodejs.org/ and try again.
 pause
 exit /b 1
)
echo Open http://127.0.0.1:4177/ in your browser when Wordfold is ready.
echo Leave this window open while you study. Press Ctrl+C to stop.
node server.mjs
if errorlevel 1 pause
