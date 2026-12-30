@echo off
rem Copyright (C) 2026 caoln (cln001x@163.com)
rem SPDX-License-Identifier: GPL-3.0-only
rem Digital Shaoda - caoln - cln001x@163.com - 89c8c3c3a318eb86
setlocal
cd /d "%~dp0" || exit /b 1
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -I -B "%~dp0play.py"
) else (
  python -I -B "%~dp0play.py"
)
if errorlevel 1 (
  echo Use Python 3.9 or newer. If the port is busy, close the earlier public game server.
  pause
)
