@echo off
title Vibe Coding Studio
cd /d "%~dp0server"
set PATH=D:\Anaconda;D:\Anaconda\Scripts;%PATH%
set FLUTTER_STORAGE_BASE_URL=https://storage.flutter-io.cn
set PUB_HOSTED_URL=https://pub.flutter-io.cn
echo Vibe Coding Studio - http://localhost:5000
call npx tsx src/index.ts
pause
