@echo off
rem Preview the website on this computer (needs Node.js). The real site runs on IIS.
cd /d "%~dp0AIE\AIE" && node server.js
