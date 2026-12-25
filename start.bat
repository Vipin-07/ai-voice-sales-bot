@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 20 or later from https://nodejs.org/.
  pause
  exit /b 1
)
echo Open http://localhost:3000 in your browser.
call npm start
pause
