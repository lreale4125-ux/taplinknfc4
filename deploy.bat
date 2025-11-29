@echo off
REM ========================================
REM Script di Deploy Completo per VPS Ubuntu
REM Uso: deploy.bat
REM ========================================

setlocal enabledelayedexpansion

REM ========================================
REM CONFIGURAZIONE VPS
REM ========================================
set VPS_HOST=85.31.236.83
set VPS_USER=root
set VPS_PATH=/home/ubuntu/taplinknfc3
set OLD_PATH=/home/ubuntu/taplinknfc

echo.
echo ========================================
echo 🚀 DEPLOY COMPLETO SU VPS UBUNTU
echo ========================================
echo.
echo 📋 Configurazione:
echo    VPS: %VPS_USER%@%VPS_HOST%
echo    Path: %VPS_PATH%
echo.
echo ⚠️  Assicurati di avere:
echo    - SSH configurato con accesso senza password
echo    - SCP installato
echo    - File .env configurato correttamente
echo.
pause

REM ========================================
REM STEP 1: BACKUP DATABASE
REM ========================================
echo.
echo 💾 Step 1: Backup database esistente...
ssh %VPS_USER%@%VPS_HOST% "mkdir -p ~/backups && if [ -f %OLD_PATH%/database.db ]; then cp %OLD_PATH%/database.db ~/backups/database_$(date +%%Y%%m%%d_%%H%%M%%S).db && cp %OLD_PATH%/database.db-wal ~/backups/database_$(date +%%Y%%m%%d_%%H%%M%%S).db-wal 2>/dev/null || true && cp %OLD_PATH%/database.db-shm ~/backups/database_$(date +%%Y%%m%%d_%%H%%M%%S).db-shm 2>/dev/null || true && echo '✅ Backup completato'; else echo 'ℹ️  Nessun database esistente trovato'; fi"
if errorlevel 1 (
    echo ❌ Errore durante il backup
    pause
    exit /b 1
)

REM ========================================
REM STEP 2: CREAZIONE DIRECTORY
REM ========================================
echo.
echo 📁 Step 2: Creazione directory...
ssh %VPS_USER%@%VPS_HOST% "mkdir -p %VPS_PATH% && mkdir -p %VPS_PATH%/public/images && mkdir -p %VPS_PATH%/public/qrcodes/qr_png && mkdir -p %VPS_PATH%/public/qrcodes/qr_svg && mkdir -p %VPS_PATH%/public/qrcodes/qr_3mf && mkdir -p %VPS_PATH%/scripts && echo '✅ Directory create'"
if errorlevel 1 (
    echo ❌ Errore durante la creazione delle directory
    pause
    exit /b 1
)

REM ========================================
REM STEP 3: UPLOAD FILE PROGETTO
REM ========================================
echo.
echo 📤 Step 3: Upload file progetto...
echo    Caricamento file sorgente...

REM Carica file principali (escludendo node_modules, .env, database, .git, dist)
scp -r src %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
if errorlevel 1 (
    echo ⚠️  Errore caricamento src, continuo...
)

scp -r public %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
if errorlevel 1 (
    echo ⚠️  Errore caricamento public, continuo...
)

scp -r client %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
if errorlevel 1 (
    echo ⚠️  Errore caricamento client, continuo...
)

scp package.json %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
scp package-lock.json %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
scp server.js %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul

if exist scripts\make_qr_3mf.py (
    scp scripts\make_qr_3mf.py %VPS_USER%@%VPS_HOST%:%VPS_PATH%/scripts/ 2>nul
)
if exist scripts\requirements.txt (
    scp scripts\requirements.txt %VPS_USER%@%VPS_HOST%:%VPS_PATH%/scripts/ 2>nul
)

if exist .env.example (
    scp .env.example %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
)
if exist README.md (
    scp README.md %VPS_USER%@%VPS_HOST%:%VPS_PATH%/ 2>nul
)

echo ✅ File caricati (esclusi node_modules, .env, database.db*, .git, dist)

REM ========================================
REM STEP 4: CONFIGURAZIONE .ENV
REM ========================================
echo.
echo ⚙️  Step 4: Configurazione .env...
ssh %VPS_USER%@%VPS_HOST% "if [ -f %OLD_PATH%/.env ]; then cp %OLD_PATH%/.env %VPS_PATH%/.env && echo '✅ .env copiato da installazione precedente'; elif [ -f %VPS_PATH%/.env.example ]; then cp %VPS_PATH%/.env.example %VPS_PATH%/.env && echo '✅ .env creato da .env.example'; else echo '❌ ERRORE: .env.example non trovato!' && exit 1; fi"
if errorlevel 1 (
    echo ❌ Errore durante la configurazione di .env
    pause
    exit /b 1
)

REM ========================================
REM STEP 5: COPIA DATABASE
REM ========================================
echo.
echo 💾 Step 5: Copia database...
ssh %VPS_USER%@%VPS_HOST% "if [ -f %OLD_PATH%/database.db ]; then cp %OLD_PATH%/database.db %VPS_PATH%/database.db && cp %OLD_PATH%/database.db-wal %VPS_PATH%/database.db-wal 2>/dev/null || true && cp %OLD_PATH%/database.db-shm %VPS_PATH%/database.db-shm 2>/dev/null || true && echo '✅ Database copiato'; else echo 'ℹ️  Nessun database esistente, verrà creato al primo avvio'; fi"

REM ========================================
REM STEP 6: INSTALLAZIONE DIPENDENZE BACKEND
REM ========================================
echo.
echo 📦 Step 6: Installazione dipendenze backend...
ssh %VPS_USER%@%VPS_HOST% "cd %VPS_PATH% && npm install --production"
if errorlevel 1 (
    echo ❌ Errore durante l'installazione delle dipendenze backend
    pause
    exit /b 1
)

REM ========================================
REM STEP 7: INSTALLAZIONE DIPENDENZE FRONTEND
REM ========================================
echo.
echo 📦 Step 7: Installazione dipendenze frontend...
ssh %VPS_USER%@%VPS_HOST% "cd %VPS_PATH%/client && npm install"
if errorlevel 1 (
    echo ❌ Errore durante l'installazione delle dipendenze frontend
    pause
    exit /b 1
)

REM ========================================
REM STEP 8: BUILD FRONTEND
REM ========================================
echo.
echo 🔨 Step 8: Build frontend...
ssh %VPS_USER%@%VPS_HOST% "cd %VPS_PATH%/client && npm run build"
if errorlevel 1 (
    echo ❌ Errore durante il build frontend
    pause
    exit /b 1
)

REM ========================================
REM STEP 9: VERIFICA BUILD
REM ========================================
echo.
echo ✅ Step 9: Verifica build...
ssh %VPS_USER%@%VPS_HOST% "if [ -d %VPS_PATH%/dist ]; then echo '✅ Build completato - cartella dist trovata'; else echo '❌ ERRORE: Build fallito! Cartella dist non trovata.' && exit 1; fi"
if errorlevel 1 (
    echo ❌ Build fallito
    pause
    exit /b 1
)

REM ========================================
REM STEP 10: RIAVVIO PM2
REM ========================================
echo.
echo 🔄 Step 10: Riavvio PM2...
ssh %VPS_USER%@%VPS_HOST% "cd %VPS_PATH% && if pm2 list | grep -q taplinknfc; then pm2 delete taplinknfc || true; fi && pm2 start server.js --name taplinknfc --cwd %VPS_PATH% && pm2 save && echo '✅ PM2 riavviato'"
if errorlevel 1 (
    echo ❌ Errore durante il riavvio di PM2
    pause
    exit /b 1
)

REM ========================================
REM STEP 11: VERIFICA SERVER
REM ========================================
echo.
echo 🔍 Step 11: Verifica server...
timeout /t 5 /nobreak >nul
ssh %VPS_USER%@%VPS_HOST% "curl -f http://localhost:3001/health > /dev/null 2>&1 && echo 'OK' || echo 'FAIL'" > temp_health.txt 2>nul
set /p HEALTH_CHECK=<temp_health.txt
del temp_health.txt 2>nul

if "%HEALTH_CHECK%"=="OK" (
    echo ✅ Server risponde correttamente
) else (
    echo ⚠️  ATTENZIONE: Il server potrebbe non rispondere ancora
    echo    Controlla i log: ssh %VPS_USER%@%VPS_HOST% "pm2 logs taplinknfc --lines 30"
)

REM ========================================
REM COMPLETAMENTO
REM ========================================
echo.
echo ========================================
echo ✅ DEPLOY COMPLETATO!
echo ========================================
echo.
echo 📝 Prossimi passi:
echo    1. Verifica .env: ssh %VPS_USER%@%VPS_HOST% "cat %VPS_PATH%/.env"
echo    2. Controlla log: ssh %VPS_USER%@%VPS_HOST% "pm2 logs taplinknfc --lines 50"
echo    3. Verifica status: ssh %VPS_USER%@%VPS_HOST% "pm2 status"
echo    4. Test endpoint: curl http://%VPS_HOST%:3001/health
echo    5. Test sito: http://%VPS_HOST%
echo.
echo 🔧 Comandi utili:
echo    - Log in tempo reale: ssh %VPS_USER%@%VPS_HOST% "pm2 logs taplinknfc"
echo    - Riavvia server: ssh %VPS_USER%@%VPS_HOST% "pm2 restart taplinknfc"
echo    - Stop server: ssh %VPS_USER%@%VPS_HOST% "pm2 stop taplinknfc"
echo    - Start server: ssh %VPS_USER%@%VPS_HOST% "pm2 start taplinknfc"
echo.
pause

