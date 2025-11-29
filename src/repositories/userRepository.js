const db = require('../config/database');

class UserRepository {
  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }

  findById(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }

  findByEmailOrUsername(email, username) {
    return db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
  }

  create(userData) {
    const { email, password, username, role, company_id, can_access_wallet, can_access_analytics, can_access_pos } = userData;
    const stmt = db.prepare(`
      INSERT INTO users (email, password, username, role, company_id, can_access_wallet, can_access_analytics, can_access_pos, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);
    const info = stmt.run(email, password, username, role || 'user', company_id || null, 
      can_access_wallet ? 1 : 0, can_access_analytics ? 1 : 0, can_access_pos ? 1 : 0);
    return { id: info.lastInsertRowid, ...userData };
  }

  updatePassword(id, hashedPassword) {
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashedPassword, id);
  }

  getAll() {
    return db.prepare(`
      SELECT u.id, u.username, u.email, u.role, u.balance_tap, 
             c.name as company_name, 
             u.can_access_wallet, u.can_access_analytics, u.can_access_pos 
      FROM users u 
      LEFT JOIN companies c ON u.company_id = c.id
    `).all();
  }

  delete(id) {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }

  updateBalance(userId, newBalance) {
    db.prepare('UPDATE users SET balance_tap = ? WHERE id = ?').run(newBalance, userId);
  }

  update(userId, userData) {
    const { username, email, role, company_id, can_access_wallet, can_access_analytics, can_access_pos } = userData;
    db.prepare(`
      UPDATE users 
      SET username = ?, email = ?, role = ?, company_id = ?, 
          can_access_wallet = ?, can_access_analytics = ?, can_access_pos = ?
      WHERE id = ?
    `).run(username, email, role || 'user', company_id || null, 
      can_access_wallet ? 1 : 0, can_access_analytics ? 1 : 0, can_access_pos ? 1 : 0, userId);
    return this.findById(userId);
  }

  getBalance(userId) {
    const user = db.prepare('SELECT balance_tap FROM users WHERE id = ?').get(userId);
    return user ? user.balance_tap : null;
  }

  getWalletData(userId) {
    const user = db.prepare('SELECT id, username, email, balance_tap FROM users WHERE id = ?').get(userId);
    const transactions = db.prepare(`
      SELECT * FROM transactions 
      WHERE user_id = ? 
      ORDER BY timestamp DESC 
      LIMIT 20
    `).all(userId);
    return { user, transactions };
  }
}

module.exports = new UserRepository();

