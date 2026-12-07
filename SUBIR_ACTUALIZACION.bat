@echo off
chcp 65001 >nul
title Reportes Dentales Online - Subir Actualizacion
cd /d "%~dp0"

echo ============================================================
echo   REPORTES DENTALES ONLINE - ACTUALIZACION EN 1 CLIC (GIT)
echo ============================================================
echo.

git remote get-url origin >nul 2>&1
if errorlevel 1 (
    echo [AVISO] Todavia no esta conectado a tu repositorio de GitHub.
    echo Ejecuta primero: git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
    echo.
    pause
    exit /b 1
)

for /f "delims=" %%i in ('git status --porcelain') do set HAS_CHANGES=1
if not defined HAS_CHANGES (
    echo No hay cambios nuevos para subir. Todo ya esta actualizado en GitHub!
    echo.
    pause
    exit /b 0
)

echo Cambios detectados:
git status --short
echo.

set /p MSG="Escribe una breve nota del cambio (o solo presiona ENTER): "
if "%MSG%"=="" (
    for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set FECHA=%%a-%%b-%%c
    set MSG=Actualizacion automatica %DATE% %TIME:~0,5%
)

echo.
echo [1/3] Agregando archivos...
git add -A

echo [2/3] Guardando version: "%MSG%"
git commit -m "%MSG%"
if errorlevel 1 (
    echo [ERROR] No se pudo crear el commit.
    pause
    exit /b 1
)

echo [3/3] Subiendo a GitHub (origin main)...
git push -u origin main
if errorlevel 1 (
    echo.
    echo [ERROR] No se pudo subir a GitHub. Verifica tu conexion a internet o tus permisos de GitHub.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   LISTO! Actualizacion subida correctamente a GitHub.
echo   En 30 a 60 segundos estara activa online en todas las tablets.
echo ============================================================
echo.
pause
