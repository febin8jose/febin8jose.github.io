@echo off
REM ============================================================================
REM  Local preview server.
REM
REM  WHY YOU NEED THIS: the pages load their text from content\*.json using
REM  fetch(). Browsers block fetch() on file:// URLs for security reasons, so
REM  double-clicking index.html shows an orange "Content could not be loaded"
REM  bar and empty sections. Serving the folder over HTTP fixes it.
REM
REM  This is only for local previewing. On GitHub Pages it already works,
REM  because that is a real web server.
REM
REM  Leave this window open while you browse. Press Ctrl+C to stop.
REM ============================================================================

cd /d "%~dp0"
set PORT=8000

echo ============================================================
echo   Febin Jose - portfolio preview
echo ============================================================
echo.

REM --- Try Python first (py launcher, then python, then python3) -------------
where py >nul 2>nul
if %errorlevel%==0 (
    echo Using Python via the py launcher.
    goto :serve_py
)
where python >nul 2>nul
if %errorlevel%==0 (
    echo Using python.
    goto :serve_python
)
where node >nul 2>nul
if %errorlevel%==0 (
    echo Python not found. Using Node instead.
    goto :serve_node
)

echo.
echo ERROR: neither Python nor Node.js was found on this machine.
echo.
echo Install either one, or preview a different way:
echo   - VS Code: install the "Live Server" extension, right-click index.html
echo   - Or just push to GitHub - it works correctly there.
echo.
pause
exit /b 1

:serve_py
start "" "http://localhost:%PORT%/index.html"
echo Serving on http://localhost:%PORT%  -  press Ctrl+C to stop.
echo.
py -m http.server %PORT%
goto :eof

:serve_python
start "" "http://localhost:%PORT%/index.html"
echo Serving on http://localhost:%PORT%  -  press Ctrl+C to stop.
echo.
python -m http.server %PORT%
goto :eof

:serve_node
start "" "http://localhost:%PORT%/index.html"
echo Serving on http://localhost:%PORT%  -  press Ctrl+C to stop.
echo.
npx --yes http-server -p %PORT% -c-1
goto :eof
