@echo off
setlocal
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 -u "%~dp0tell_whisper_host.py"
  exit /b %errorlevel%
)
where python >nul 2>nul
if %errorlevel%==0 (
  python -u "%~dp0tell_whisper_host.py"
  exit /b %errorlevel%
)
echo Python not found in PATH. 1>&2
exit /b 1
