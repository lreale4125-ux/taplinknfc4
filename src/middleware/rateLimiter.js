const rateLimit = require('express-rate-limit');

// Rate limiter globale (più permissivo)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minuti
  limit: 300, // 300 richieste per finestra
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Troppe richieste, riprova più tardi.' },
  skip: (req) => {
    // Skip rate limiting per health checks
    return req.path === '/health' || req.path === '/api/health';
  }
});

// Rate limiter per autenticazione (più restrittivo)
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 ora
  limit: 10, // Solo 10 tentativi di login per ora
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Troppi tentativi di accesso, riprova tra un\'ora.' },
  skipSuccessfulRequests: true // Non contare le richieste riuscite
});

// Rate limiter per geocoding (API esterna a pagamento)
const geocodeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 ora
  limit: 100, // 100 richieste geocoding per ora
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Limite geocoding raggiunto, riprova più tardi.' }
});

// Rate limiter per operazioni admin (più permissivo ma comunque limitato)
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minuti
  limit: 200, // 200 richieste admin per finestra
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Troppe richieste admin, riprova più tardi.' },
  skip: (req) => {
    // Skip per utenti admin autenticati (già verificati dal middleware auth)
    return req.user && req.user.role === 'admin';
  }
});

module.exports = {
  limiter,
  authLimiter,
  geocodeLimiter,
  adminLimiter
};
