@echo off
setlocal DisableDelayedExpansion
title Quantelligence Q94 - CPU test only
set "APP=%~dp0mine.py"
cd /d "%SystemRoot%\System32" || exit /b 1
set "RUN=py -3"
py -3 -I -B -c "import sys" >nul 2>&1
if errorlevel 1 set "RUN=python"
%RUN% -I -B -c "import cryptography" >nul 2>&1
if errorlevel 1 goto missing
%RUN% -I -B "%APP%" solo
goto end
:missing
echo Requires Python and cryptography. Read README.md.
:end
pause
