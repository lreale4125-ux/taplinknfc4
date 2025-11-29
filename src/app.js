const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { limiter, geocodeLimiter } = require('./middleware/rateLimiter');
const motivationalMiddleware = require('./middleware/motivationalMiddleware');
const errorHandler = require('./middleware/errorHandler');
const { authenticateToken, requireAdmin } = require('./middleware/auth');
const { CORS_ORIGIN } = require('./config/env');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const redirectRoutes = require('./routes/redirectRoutes');
const motivationalRoutes = require('./routes/motivazionalRoute');

const app = express();

// Security: Helmet con configurazione sicura
app.use(helmet({ 
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Necessario per React in dev
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "data:"],
    },
  },
  crossOriginEmbedderPolicy: false 
}));

// Rate limiting globale
app.use(limiter);

// Logging
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS
app.use(cors({ 
  origin: CORS_ORIGIN || '*', 
  credentials: true 
}));

// Health check endpoint (prima del rate limiting)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 1. Gestione Redirect e Motivazionale (Priorità Alta)
app.use('/', redirectRoutes);
app.use(motivationalMiddleware);

// 2. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', motivationalRoutes);

// 3. Servire file statici generati dal Backend (es. QR Codes)
// SOLO la cartella specifica, NON la root del progetto
app.use('/qrcodes', express.static(path.join(__dirname, '../public/qrcodes'), {
  // Prevenire directory listing
  index: false,
  // Headers di sicurezza
  setHeaders: (res) => {
    res.set('X-Content-Type-Options', 'nosniff');
  }
}));

// 3.1. Servire file HTML statici dalla cartella public (per compatibilità)
// Solo file HTML specifici, non tutta la cartella
app.use('/images', express.static(path.join(__dirname, '../public/images'), {
  index: false,
  setHeaders: (res) => {
    res.set('X-Content-Type-Options', 'nosniff');
  }
}));

// 4. Servire il Frontend React Compilato (cartella 'dist')
// SOLO la cartella dist, NON la root
app.use(express.static(path.join(__dirname, '../dist'), {
  index: false,
  setHeaders: (res) => {
    res.set('X-Content-Type-Options', 'nosniff');
  }
}));

// 4.1. Servire file HTML statici specifici (admin, dashboard, wallet, pos, register, login)
// Questi file devono essere serviti PRIMA del fallback React

// Pannello Admin - PROTETTO: solo utenti admin autenticati possono accedere
app.get('/admin_panel.html', authenticateToken, requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin_panel.html'));
});
app.get('/dashboard_utente.html', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/dashboard_utente.html'));
});
app.get('/wallet.html', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/wallet.html'));
});
app.get('/pos.html', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/pos.html'));
});
app.get('/register.html', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/register.html'));
});
app.get('/index.html', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// 5. Fallback per React Router (SPA)
// Se nessuna rotta API o file statico corrisponde, restituisci index.html
app.get('*', (req, res) => {
  // Non servire index.html per richieste API
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  
  // Solo per richieste non-API, servire il frontend React
  res.sendFile(path.join(__dirname, '../dist/index.html'), (err) => {
    if (err) {
      res.status(404).json({ error: 'Page not found' });
    }
  });
});

// Error handler (deve essere l'ultimo middleware)
app.use(errorHandler);

module.exports = app;
