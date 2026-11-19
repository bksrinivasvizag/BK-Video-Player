@echo off
cd /d "%~dp0"
if not exist ".github\workflows" mkdir ".github\workflows"
if exist "build.yml" move /y "build.yml" ".github\workflows\build.yml" >nul
if exist ".github\workflows\build.yml" (echo Done: the build file is now in .github\workflows) else (echo build.yml not found)
pause
