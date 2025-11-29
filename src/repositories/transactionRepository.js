const db = require('../config/database');

class TransactionRepository {
  create(transactionData) {
    const { user_id, tap_change, type, description } = transactionData;
    const stmt = db.prepare(`
      INSERT INTO transactions (user_id, tap_change, type, description, timestamp)
      VALUES (?, ?, ?, ?, datetime('now'))
    `);
    const info = stmt.run(user_id, tap_change, type, description || null);
    return { id: info.lastInsertRowid };
  }

  findByUserId(userId, limit = 20) {
    return db.prepare(`
      SELECT * FROM transactions 
      WHERE user_id = ? 
      ORDER BY timestamp DESC 
      LIMIT ?
    `).all(userId, limit);
  }
}

module.exports = new TransactionRepository();

