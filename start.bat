@echo off
setlocal
title Hardware Lab
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "HARDWARE_LAB_DEFAULT_PORT=1040"
if "%PORT_MANAGER_MODE%"=="1" if defined PORT set "HARDWARE_LAB_PORT=%PORT%"
if not defined HARDWARE_LAB_PORT if not defined PORT set "HARDWARE_LAB_PORT=%HARDWARE_LAB_DEFAULT_PORT%"
if exist ".venv\Scripts\python.exe" (
  set "LAB_PYTHON=.venv\Scripts\python.exe"
  goto launch
)
where python >nul 2>nul
if errorlevel 1 goto launcher
python -c "import fastapi, uvicorn; from pydantic import model_validator; import sys; assert sys.version_info >= (3,10)" >nul 2>nul
if not errorlevel 1 (
  set "LAB_PYTHON=python"
  goto launch
)
python -m venv .venv
if errorlevel 1 exit /b 1
goto install
:launcher
where py >nul 2>nul
if errorlevel 1 (
  echo Hardware Lab requires Python 3.10 or later.
  exit /b 1
)
py -3 -m venv .venv
if errorlevel 1 exit /b 1
:install
set "LAB_PYTHON=.venv\Scripts\python.exe"
:launch
"%LAB_PYTHON%" -c "import sys; assert sys.version_info >= (3,10)" >nul 2>nul
if errorlevel 1 (
  echo Hardware Lab requires Python 3.10 or later.
  exit /b 1
)
"%LAB_PYTHON%" -c "import fastapi, uvicorn; from pydantic import model_validator" >nul 2>nul
if errorlevel 1 (
  "%LAB_PYTHON%" -m pip install -r requirements.txt
  if errorlevel 1 exit /b 1
)
"%LAB_PYTHON%" -u run.py %*
exit /b %errorlevel%
