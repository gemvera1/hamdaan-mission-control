@echo off
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js to run the preview.
  pause
  exit /b 1
)
node "%~dp0preview-server.cjs"
if errorlevel 1 pause
