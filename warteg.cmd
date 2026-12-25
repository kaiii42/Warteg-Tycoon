@echo off
setlocal
set "PATH=%~dp0.runtime\node-v22.16.0-win-x64;%PATH%"
call npm.cmd %*
