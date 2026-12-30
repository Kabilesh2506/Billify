@echo off
REM ============================================================
REM  Billify backend launcher.
REM  Runs on port 8010 (the app is configured to use this port).
REM  Just double-click this file and leave the window open.
REM ============================================================

cd /d "D:\Billify\backend"

echo.
echo [1/2] Freeing port 8010 if something is already using it ...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8010 ^| findstr LISTENING') do (
    echo     - ending old process %%a
    taskkill /F /PID %%a >nul 2>&1
)

echo [2/2] Starting Billify backend (port 8010) ...
echo.
echo     Leave this window OPEN while you use the app.
echo     Press Ctrl+C here to stop the server.
echo.

call "venv\Scripts\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8010

pause
