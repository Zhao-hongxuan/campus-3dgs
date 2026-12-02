@echo off
chcp 65001 >nul
title 教学楼虚拟导览 - 启动器
cd /d "%~dp0"

echo.
echo  ============================================
echo    教学楼虚拟导览
echo  ============================================
echo.

rem ---- 优先用 Node.js ----
where node >nul 2>&1
if not errorlevel 1 (
    echo  [1/2] 检测到 Node.js
    echo  [2/2] 正在启动本地服务器...
    echo.
    node server.cjs
    goto :end
)

rem ---- 备选：Python ----
where python >nul 2>&1
if not errorlevel 1 goto :use_python
where py >nul 2>&1
if not errorlevel 1 goto :use_py

echo  [错误] 未找到 Node.js 或 Python
echo.
echo  请先安装其中之一：
echo    Node.js  https://nodejs.org/     （推荐）
echo    Python   https://www.python.org/
echo.
pause
exit /b 1

:use_python
echo  [1/2] 检测到 Python
echo  [2/2] 正在启动本地服务器...
echo.
echo  浏览器即将自动打开，若未打开请手动访问：
echo      http://localhost:8080/campus/tour.html
echo.
start "" "http://localhost:8080/campus/tour.html"
python -m http.server 8080
goto :end

:use_py
echo  [1/2] 检测到 Python (py launcher)
echo  [2/2] 正在启动本地服务器...
echo.
echo  浏览器即将自动打开，若未打开请手动访问：
echo      http://localhost:8080/campus/tour.html
echo.
start "" "http://localhost:8080/campus/tour.html"
py -m http.server 8080
goto :end

:end
echo.
echo  服务器已停止。
pause
