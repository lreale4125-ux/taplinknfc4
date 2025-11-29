# 🚀 TAPLINK NFC Analytics Platform - Versione 2.0.0

Piattaforma sicura e moderna per analytics NFC con architettura enterprise-grade, sistema di pagamento integrato e app motivazionale.

## ✨ Caratteristiche Principali

- 🔐 **Sicurezza Enterprise**: Protezione contro XSS, SQL Injection, Information Leakage
- 🏗️ **Architettura Modulare**: Repository Pattern, Service Layer, Validazione Zod
- ⚡ **Performance**: Rate Limiting intelligente, gestione errori ottimizzata
- 🎨 **Frontend Moderno**: React 18 con Vite, componenti modulari
- 📊 **Analytics Avanzati**: Tracking completo click, geolocalizzazione, device detection, heatmap
- 💳 **Wallet Integrato**: Sistema di pagamento interno con TAP
- 🌟 **App Motivazionale**: Frasi motivazionali personalizzate con Google OAuth
- 📱 **QR Code & NFC**: Generazione QR code (PNG, SVG, 3MF) e tracking NFC

## 🛡️ Sicurezza

### Vulnerabilità Risolte

- ✅ **File System Exposure**: Rimossa esposizione root, solo cartelle specifiche servite
- ✅ **Hardcoded Secrets**: Chiavi API rimosse dal codice, gestite via `.env`
- ✅ **XSS Protection**: Sanitizzazione automatica React, nessun `innerHTML` non sicuro
- ✅ **Error Information Leakage**: Messaggi generici in produzione
- ✅ **Rate Limiting**: Protezione brute-force e DoS
- ✅ **SQL Injection**: Prepared statements con better-sqlite3
- ✅ **CORS**: Configurazione sicura per domini specifici

### Best Practices Implementate

- Validazione input con Zod
- Repository Pattern per isolamento database
- Service Layer per logica business
- Error handling centralizzato
- Helmet per security headers
- JWT per autenticazione sicura

## 📁 Struttura Progetto

```
/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── components/      # Componenti React (Login, Dashboard, AdminPanel)
│   │   ├── services/       # API services
│   │   ├── hooks/          # Custom hooks (useAuth)
│   │   └── App.jsx
│   └── package.json
│
├── src/                    # Backend
│   ├── config/             # Configurazione (DB, env)
│   ├── controllers/        # HTTP handlers
│   ├── middleware/        # Auth, validation, rate limit
│   ├── repositories/       # Data access layer
│   ├── routes/             # Route definitions
│   ├── services/           # Business logic
│   ├── utils/              # Utilities (QR generator, analytics)
│   └── validators/         # Zod schemas
│
├── public/                 # Assets statici
│   ├── images/            # Immagini
│   ├── qrcodes/           # QR codes generati (qr_png, qr_svg, qr_3mf)
│   └── motivazional/      # App motivazionale
│
├── scripts/                # Script Python per QR 3MF
│   ├── make_qr_3mf.py
│   └── requirements.txt
│
├── dist/                   # Frontend compilato (generato)
├── server.js              # Entry point
├── deploy.bat           # Script deploy automatico Windows
├── DEPLOY_MANUALE.md      # Guida deploy manuale
└── package.json
```

## 🚀 Quick Start

### Prerequisiti

- Node.js 18+
- npm
- SQLite3 (incluso in better-sqlite3)
- Python 3.8+ (opzionale, per generazione QR 3MF)

### Installazione Locale

1. **Clona il repository**:
   ```bash
   git clone <repository-url>
   cd tapriscrivipy
   ```

2. **Installa dipendenze**:
   ```bash
   # Backend
   npm install
   
   # Frontend
   cd client
   npm install
   cd ..
   ```

3. **Configura environment**:
   ```bash
   cp .env.example .env
   # Modifica .env con i tuoi valori
   ```

4. **Genera JWT_SECRET**:
   ```bash
   openssl rand -base64 32
   # Aggiungi il risultato a .env come JWT_SECRET
   ```

5. **Build frontend**:
   ```bash
   cd client
   npm run build
   cd ..
   ```

6. **Avvia server**:
   ```bash
   npm start
   ```

Il server sarà disponibile su `http://localhost:3001`

## 🔧 Configurazione

### Variabili Environment

Copia `.env.example` in `.env` e configura:

```env
# Server
NODE_ENV=production
PORT=3001

# Database
DATABASE_PATH=./database.db

# JWT
JWT_SECRET=<genera-con-openssl-rand-base64-32>

# CORS
CORS_ORIGIN=https://taplinknfc.it

# Motivazionale
MOTIVATIONAL_URL=https://motivazional.taplinknfc.it

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# API Keys (opzionali)
OPENCAGE_API_KEY=your_opencage_key
GEMINI_API_KEY=your_gemini_key
```

**⚠️ IMPORTANTE**: Non committare mai il file `.env`!

### Setup Google OAuth

1. Vai a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuovo progetto o seleziona uno esistente
3. Abilita Google+ API
4. Crea credenziali OAuth 2.0
5. Aggiungi URI di reindirizzamento: `https://tuodominio.com/api/auth/google/callback`
6. Copia Client ID e Client Secret in `.env`

## 📦 Deploy

### Deploy Automatico (Windows)

Usa lo script `deploy.bat` per deploy automatico:

```cmd
deploy.bat
```

Lo script esegue automaticamente:
- Backup database
- Upload file
- Installazione dipendenze
- Build frontend
- Riavvio PM2

### Deploy Manuale

Vedi [DEPLOY_MANUALE.md](DEPLOY_MANUALE.md) per istruzioni dettagliate.

### Quick Deploy con PM2

```bash
# Installa PM2 globalmente
npm install -g pm2

# Avvia server
pm2 start server.js --name taplinknfc --cwd /path/to/project

# Salva configurazione
pm2 save

# Abilita avvio automatico
pm2 startup
# Segui le istruzioni mostrate
```

## 🏗️ Architettura

### Backend

#### Repository Pattern
Tutti gli accessi al database sono isolati nei repository:
- `userRepository.js` - Gestione utenti
- `linkRepository.js` - Gestione link
- `analyticsRepository.js` - Analytics e statistiche
- `companyRepository.js` - Gestione aziende
- `selectorRepository.js` - Gestione selettori
- `transactionRepository.js` - Transazioni wallet
- `keychainRepository.js` - Gestione keychain NFC

#### Service Layer
Logica di business nei service:
- `authService.js` - Autenticazione e autorizzazione
- `userService.js` - Operazioni utente
- `adminService.js` - Operazioni admin
- `googleAuthService.js` - OAuth Google
- `motivational.js` - App motivazionale

#### Validazione
Tutti gli input sono validati con Zod:
- `authValidators.js` - Login, register
- `userValidators.js` - Payment, transactions
- `adminValidators.js` - CRUD operations

### Frontend

#### Componenti Principali
- `Login.jsx` - Pagina login con Google OAuth
- `UserDashboard.jsx` - Dashboard utente con analytics
- `AdminPanel.jsx` - Pannello admin completo
- `DashboardLayout.jsx` - Layout condiviso
- `ProtectedRoute.jsx` - Route protette

#### Services
- `api.js` - Client API centralizzato
- `authService.js` - Gestione autenticazione

## 🔐 Sicurezza

### Rate Limiting

- **Globale**: 300 richieste / 15 minuti
- **Auth**: 10 tentativi / ora
- **Admin**: 200 richieste / 15 minuti
- **Geocode**: 100 richieste / ora

### Validazione

Tutti gli endpoint validano:
- Tipo dati
- Formato (email, URL, etc.)
- Lunghezza minima/massima
- Valori permessi

### Error Handling

- Logging completo lato server
- Messaggi user-friendly al client
- Dettagli solo in development

## 📊 Funzionalità

### Analytics

- Tracking click totali, QR, NFC
- Geolocalizzazione (città, paese)
- Device detection (mobile, desktop, tablet)
- Heatmap oraria (click per ora/giorno)
- Grafici temporali (giorno, settimana, mese)
- Mappa geografica interattiva

### Wallet

- Sistema di pagamento interno
- Transazioni TAP
- Storico transazioni
- Bilancio utente

### Admin Panel

- Gestione utenti (crea, modifica, elimina)
- Gestione link (crea, modifica, elimina)
- Gestione aziende e selettori
- Generazione QR code (PNG, SVG, 3MF)
- Analytics dettagliate
- Reset dati di test
- Aggiustamento bilanci

### Motivazionale

- Frasi motivazionali personalizzate
- Categorie: Motivazione, Studio, Successo
- Google OAuth per accesso
- Sistema nickname personalizzato
- Gioco "Indovina l'autore"

## 🧪 Testing

### Health Check

```bash
curl http://localhost:3001/health
```

Risposta:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'
```

## 🐛 Troubleshooting

### Server non si avvia

1. Verifica variabili environment:
   ```bash
   node -e "require('./src/config/env'); console.log('Env OK')"
   ```

2. Verifica porta disponibile:
   ```bash
   netstat -tulpn | grep 3001
   ```

3. Controlla log:
   ```bash
   pm2 logs taplinknfc --lines 50
   ```

### Frontend non si carica

1. Rebuild frontend:
   ```bash
   cd client
   npm run build
   ```

2. Verifica che `dist/` esista e contenga `index.html`

### Database errors

1. Verifica permessi file:
   ```bash
   ls -la database.db*
   ```

2. Ripristina da backup:
   ```bash
   cp ~/backups/database_YYYYMMDD_HHMMSS.db database.db
   ```

### Google OAuth non funziona

1. Verifica Client ID e Secret in `.env`
2. Verifica URI di reindirizzamento in Google Console
3. Controlla log per errori:
   ```bash
   pm2 logs taplinknfc | grep -i google
   ```

## 📝 Changelog

### v2.0.0 (Current)

- ✅ Ristrutturazione completa architettura
- ✅ Risoluzione vulnerabilità critiche
- ✅ Implementazione Repository Pattern
- ✅ Service Layer per business logic
- ✅ Validazione con Zod
- ✅ Frontend React moderno
- ✅ Rate limiting avanzato
- ✅ Error handling sicuro
- ✅ Dashboard analytics completa
- ✅ Admin panel React
- ✅ App motivazionale integrata
- ✅ Google OAuth
- ✅ Generazione QR code 3MF

## 📚 Documentazione

- [DEPLOY_MANUALE.md](DEPLOY_MANUALE.md) - Guida deploy manuale completa
- [deploy.bat](deploy.bat) - Script deploy automatico Windows

## 🤝 Supporto

Per problemi o domande:
1. Controlla i log PM2: `pm2 logs taplinknfc`
2. Verifica configurazione `.env`
3. Consulta [DEPLOY_MANUALE.md](DEPLOY_MANUALE.md) per troubleshooting

## 📄 Licenza

Questo progetto è proprietario. Tutti i diritti riservati.

---

**Versione**: 2.0.0  
**Ultimo aggiornamento**: 2024
