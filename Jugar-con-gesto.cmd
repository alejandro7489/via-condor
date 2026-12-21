@echo off
setlocal
cd /d "%~dp0"
node scripts\play.mjs
if errorlevel 1 pause
endlocal
