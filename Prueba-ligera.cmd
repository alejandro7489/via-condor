@echo off
setlocal
cd /d "%~dp0"
node scripts\play.mjs --lite
if errorlevel 1 pause
endlocal
