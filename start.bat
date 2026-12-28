@echo off
cd /d "%~dp0"
set "PY=C:\Users\maxar\AppData\Local\Microsoft\WindowsApps\PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0\python.exe"
if not exist "%PY%" set "PY=python"
echo Keep this window open. Close it to stop the site.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8000"
"%PY%" serve.py
pause