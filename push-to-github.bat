@echo off
cd /d "%~dp0"
echo Pushing changes to GitHub...
echo.

git add .
git commit -m "Update %date% %time%"
git push

echo.
echo Done! Press any key to close.
pause >nul