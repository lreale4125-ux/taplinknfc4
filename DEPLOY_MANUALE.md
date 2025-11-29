# 📋 Guida Deploy Manuale

Questa guida descrive come fare il deploy manuale del progetto sulla VPS Ubuntu.

## 📋 Prerequisiti

- Accesso SSH alla VPS
- Node.js e npm installati sulla VPS
- PM2 installato globalmente (`npm install -g pm2`)
- Nginx configurato (opzionale, per reverse proxy)

## 🔧 Configurazione VPS

### Informazioni VPS
- **Host**: `85.31.236.83`
- **User**: `root`
- **Path**: `/home/ubuntu/taplinknfc3`

## 📤 Step 1: Upload File

### Da Windows (usando SCP)

```powershell
# Carica file sorgente
scp -r src root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp -r public root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp -r client root@85.31.236.83:/home/ubuntu/taplinknfc3/

# Carica file configurazione
scp package.json root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp package-lock.json root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp server.js root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp .env.example root@85.31.236.83:/home/ubuntu/taplinknfc3/
```

### Da Linux/Mac

```bash
# Carica file sorgente
scp -r src root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp -r public root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp -r client root@85.31.236.83:/home/ubuntu/taplinknfc3/

# Carica file configurazione
scp package.json root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp package-lock.json root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp server.js root@85.31.236.83:/home/ubuntu/taplinknfc3/
scp .env.example root@85.31.236.83:/home/ubuntu/taplinknfc3/
```

## 🔐 Step 2: Configurazione .env

Connettiti alla VPS e configura il file `.env`:

```bash
ssh root@85.31.236.83
cd /home/ubuntu/taplinknfc3

# Se esiste un .env precedente, copialo
cp /home/ubuntu/taplinknfc/.env .env 2>/dev/null || cp .env.example .env

# Modifica .env con i valori corretti
nano .env
```

Variabili importanti da configurare:
- `NODE_ENV=production`
- `PORT=3001`
- `JWT_SECRET` (genera con: `openssl rand -base64 32`)
- `CORS_ORIGIN` (es: `https://taplinknfc.it`)
- `MOTIVATIONAL_URL` (es: `https://motivazional.taplinknfc.it`)
- `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`
- `DATABASE_PATH` (opzionale, default: `./database.db`)

## 💾 Step 3: Backup Database (se esiste)

```bash
# Crea backup
mkdir -p ~/backups
cp /home/ubuntu/taplinknfc/database.db ~/backups/database_$(date +%Y%m%d_%H%M%S).db 2>/dev/null || true
cp /home/ubuntu/taplinknfc/database.db-wal ~/backups/database_$(date +%Y%m%d_%H%M%S).db-wal 2>/dev/null || true
cp /home/ubuntu/taplinknfc/database.db-shm ~/backups/database_$(date +%Y%m%d_%H%M%S).db-shm 2>/dev/null || true

# Copia database esistente (se presente)
cp /home/ubuntu/taplinknfc/database.db /home/ubuntu/taplinknfc3/database.db 2>/dev/null || true
cp /home/ubuntu/taplinknfc/database.db-wal /home/ubuntu/taplinknfc3/database.db-wal 2>/dev/null || true
cp /home/ubuntu/taplinknfc/database.db-shm /home/ubuntu/taplinknfc3/database.db-shm 2>/dev/null || true
```

## 📦 Step 4: Installazione Dipendenze

```bash
cd /home/ubuntu/taplinknfc3

# Installa dipendenze backend
npm install --production

# Installa dipendenze frontend
cd client
npm install
```

## 🔨 Step 5: Build Frontend

```bash
cd /home/ubuntu/taplinknfc3/client
npm run build

# Verifica che la cartella dist sia stata creata
ls -la ../dist
```

## 🚀 Step 6: Avvio/Riavvio Server

### Prima installazione

```bash
cd /home/ubuntu/taplinknfc3
pm2 start server.js --name taplinknfc --cwd /home/ubuntu/taplinknfc3
pm2 save
pm2 startup  # Segui le istruzioni per abilitare avvio automatico
```

### Aggiornamento esistente

```bash
cd /home/ubuntu/taplinknfc3
pm2 restart taplinknfc
# oppure
pm2 delete taplinknfc
pm2 start server.js --name taplinknfc --cwd /home/ubuntu/taplinknfc3
pm2 save
```

## ✅ Step 7: Verifica

```bash
# Controlla status PM2
pm2 status

# Controlla log
pm2 logs taplinknfc --lines 50

# Test endpoint health
curl http://localhost:3001/health

# Test da esterno (se configurato)
curl http://85.31.236.83:3001/health
```

## 🔧 Comandi Utili

### Gestione PM2

```bash
# Visualizza status
pm2 status

# Visualizza log in tempo reale
pm2 logs taplinknfc

# Visualizza ultime 50 righe
pm2 logs taplinknfc --lines 50

# Riavvia server
pm2 restart taplinknfc

# Stop server
pm2 stop taplinknfc

# Start server
pm2 start taplinknfc

# Elimina processo
pm2 delete taplinknfc

# Monitor risorse
pm2 monit
```

### Debug

```bash
# Controlla errori nel database
cd /home/ubuntu/taplinknfc3
node -e "const db = require('./src/config/database'); console.log('DB OK'); db.close();"

# Test connessione database
sqlite3 database.db "SELECT COUNT(*) FROM users;"

# Verifica variabili ambiente
cd /home/ubuntu/taplinknfc3
node -e "require('./src/config/env'); console.log('Env OK');"
```

### Backup Database

```bash
# Backup manuale
mkdir -p ~/backups
cp /home/ubuntu/taplinknfc3/database.db ~/backups/database_$(date +%Y%m%d_%H%M%S).db
cp /home/ubuntu/taplinknfc3/database.db-wal ~/backups/database_$(date +%Y%m%d_%H%M%S).db-wal 2>/dev/null || true
cp /home/ubuntu/taplinknfc3/database.db-shm ~/backups/database_$(date +%Y%m%d_%H%M%S).db-shm 2>/dev/null || true
```

## 🐛 Risoluzione Problemi

### Server non risponde

```bash
# Controlla log
pm2 logs taplinknfc --lines 100

# Verifica che la porta sia in ascolto
netstat -tulpn | grep 3001

# Riavvia server
pm2 restart taplinknfc
```

### Errori di build

```bash
# Pulisci e ricostruisci
cd /home/ubuntu/taplinknfc3/client
rm -rf node_modules dist
npm install
npm run build
```

### Errori database

```bash
# Verifica permessi
ls -la /home/ubuntu/taplinknfc3/database.db*

# Ripristina da backup
cp ~/backups/database_YYYYMMDD_HHMMSS.db /home/ubuntu/taplinknfc3/database.db
```

### Errori di dipendenze

```bash
# Pulisci e reinstalla
cd /home/ubuntu/taplinknfc3
rm -rf node_modules
npm install --production

cd client
rm -rf node_modules dist
npm install
npm run build
```

## 📝 Note

- Il database viene inizializzato automaticamente al primo avvio
- I file QR code vengono generati in `public/qrcodes/`
- I log PM2 vengono salvati in `~/.pm2/logs/`
- Il file `.env` NON deve essere committato nel repository

