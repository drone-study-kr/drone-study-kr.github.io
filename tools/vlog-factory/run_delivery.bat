@echo off
rem One click delivery. Korean messages come from run_delivery.py
chcp 65001 >nul
setlocal
cd /d "%~dp0"
set PYTHONUTF8=1
set "PY=.venv\Scripts\python.exe"
if exist ".venv\ready.txt" goto run
echo [vlog-factory] First run: preparing Python packages...
where py >nul 2>nul
if not errorlevel 1 (py -3 -m venv .venv) else (python -m venv .venv)
if not exist "%PY%" goto nopython
"%PY%" -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto nopip
echo ok> ".venv\ready.txt"
:run
"%PY%" run_delivery.py %*
set "RC=%ERRORLEVEL%"
goto end
:nopython
echo [vlog-factory] Python 3.9 or newer is missing. Install it from python.org and check "Add to PATH".
set "RC=2"
goto end
:nopip
echo [vlog-factory] Package install failed. Check the internet connection and run again.
set "RC=2"
:end
if not defined VLOG_NO_PAUSE pause
exit /b %RC%
