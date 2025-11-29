// Carica configurazione ambiente PRIMA di qualsiasi altro import
require('./src/config/env');

// Inizializza il database PRIMA di caricare l'app per evitare dipendenza circolare
const db = require('./src/config/database');
const { initializeDatabase } = require('./src/config/databaseInit');
initializeDatabase(db);

const app = require('./src/app');
const { PORT } = require('./src/config/env');

// Gestione chiusura sicura
process.on('SIGINT', () => {
  console.log('🛑 Closing database connection...');
  const db = require('./src/config/database');
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('🛑 Closing database connection...');
  const db = require('./src/config/database');
  db.close();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`✅ Secure Server running on port ${PORT}`);
  console.log(`🛡️  Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 CORS Origin: ${process.env.CORS_ORIGIN || 'all'}`);
});
