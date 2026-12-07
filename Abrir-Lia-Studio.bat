@echo off
title Lia Studio - servidor local
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Abrir-Lia-Studio.ps1"
if errorlevel 1 pause
