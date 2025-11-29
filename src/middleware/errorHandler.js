// Middleware per gestione errori centralizzata
const errorHandler = (err, req, res, next) => {
  // Log errore completo sul server (solo in development)
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Error:', err);
  } else {
    // In produzione, log solo informazioni essenziali
    console.error('❌ Error:', err.message);
  }

  // Errore di validazione
  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: 'Errore di validazione',
      details: err.errors
    });
  }

  // Errore JWT
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Token non valido o scaduto'
    });
  }

  // Errore generico - Messaggi user-friendly
  const statusCode = err.statusCode || 500;
  let errorMessage = 'Errore interno del server';
  
  // Messaggi user-friendly per errori comuni
  if (err.message && err.message.includes('Credenziali non valide')) {
    errorMessage = 'Credenziali non valide';
  } else if (err.message && err.message.includes('non trovato')) {
    errorMessage = err.message;
  } else if (err.message && err.message.includes('già registrato')) {
    errorMessage = err.message;
  } else if (statusCode === 401) {
    errorMessage = 'Non autorizzato';
  } else if (statusCode === 403) {
    errorMessage = 'Accesso negato';
  } else if (statusCode === 404) {
    errorMessage = 'Risorsa non trovata';
  } else if (statusCode === 400) {
    errorMessage = err.message || 'Richiesta non valida';
  }
  
  res.status(statusCode).json({
    error: errorMessage,
    // In development, mostra anche il messaggio per debug
    ...(process.env.NODE_ENV === 'development' && { message: err.message, stack: err.stack })
  });
};

module.exports = errorHandler;

