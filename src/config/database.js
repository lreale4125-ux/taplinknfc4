const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DATABASE_PATH 
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(__dirname, '../../database.db');

console.log(`🔌 Connecting to database at: ${dbPath}`);

const db = new Database(dbPath, { 
  verbose: process.env.NODE_ENV === 'development' ? console.log : null 
});

// Performance tuning
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('🛑 Closing database connection...');
  db.close();
  process.exit(0);
});

module.exports = db;

// L'inizializzazione è gestita da server.js per evitare dipendenza circolare
// NON chiamare initializeDatabase() qui - server.js lo fa dopo aver caricato db

