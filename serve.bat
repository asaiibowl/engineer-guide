@echo off
rem Local preview of the guide: http://127.0.0.1:8000/engineer-guide/
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONUTF8=1

python -m mkdocs --version >/dev/null 2>&1 || (
  echo [setup] mkdocs not found. Installing from requirements.txt ...
  python -m pip install -r requirements.txt || (echo [error] pip install failed. & pause & exit /b 1)
)

echo Starting local server. Close this window or press Ctrl+C to stop.
echo URL: http://127.0.0.1:8000/engineer-guide/
python -m mkdocs serve -a 127.0.0.1:8000 --open
pause
